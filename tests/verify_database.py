from pathlib import Path
import re
import subprocess
import sys

DEV = ("db", "mdh_booking", "mdh_dev")
TEST = ("db-test", "mdh_booking_test", "mdh_test")
ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "source/mdh-codex-handoff/database"

def run(*args, data=None):
    return subprocess.run(["docker", "compose", "--profile", "test", *args],
                          cwd=ROOT, input=data, capture_output=True)

def require(result, label):
    if result.returncode:
        raise RuntimeError(label + ": " + result.stderr.decode("utf-8", errors="replace"))
    return result.stdout.decode("utf-8").strip()

def db(target, query):
    svc, schema, _ = target
    command = ('MYSQL_PWD="$MYSQL_PASSWORD" exec mysql --protocol=tcp '
               '-h 127.0.0.1 -u "$MYSQL_USER" --database="$MYSQL_DATABASE" -NB')
    return run("exec", "-T", svc, "sh", "-ec", command, data=query.encode("utf-8"))

def sql(target, query):
    return require(db(target, query), target[0] + " SQL")

def check(label, passed, detail):
    print(f"{'PASS' if passed else 'FAIL'} | {label} | {detail}", flush=True)
    if not passed:
        raise RuntimeError(label)

def apply(target):
    schema = (SOURCE / "migrations/001_initial_schema.sql").read_text(encoding="utf-8")
    seed = (SOURCE / "seeds/001_reference_data.sql").read_text(encoding="utf-8")
    # Docker already provisions the intended schema. Never execute source routing directives.
    schema, count = re.subn(
        r"(?m)^CREATE DATABASE IF NOT EXISTS mdh_booking\s+"
        r"CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;\nUSE mdh_booking;\n",
        "", schema)
    if count != 1 or re.search(r"(?im)^\s*(USE|CREATE\s+DATABASE)\b", schema + seed):
        raise RuntimeError("Unexpected schema-routing SQL; refusing to apply")
    identity = sql(target, "SELECT DATABASE(), CURRENT_USER(), @@version, @@server_uuid;")
    if identity.split("\t")[:2] != [target[1], target[2] + "@%"]:
        raise RuntimeError("Unexpected database or client identity")
    sql(target, schema)
    sql(target, seed)

def fingerprint(target):
    return sql(target, """
        SELECT (SELECT COUNT(*) FROM roles), (SELECT COUNT(*) FROM permissions),
               (SELECT COUNT(*) FROM lookup_options), (SELECT COUNT(*) FROM role_permissions);
    """)

def verify():
    ids = [sql(t, "SELECT DATABASE(), CURRENT_USER(), @@version, @@server_uuid;").split("\t")
           for t in (DEV, TEST)]
    check("Service identity and database isolation",
          ids[0][0:2] == [DEV[1], DEV[2]+"@%"] and
          ids[1][0:2] == [TEST[1], TEST[2]+"@%"] and ids[0][3] != ids[1][3],
          " | ".join(" ".join(x[:3]) for x in ids) + "; distinct MySQL server UUIDs")
    for target, other in ((DEV, TEST), (TEST, DEV)):
        denied = db(target, f"SELECT COUNT(*) FROM {other[1]}.roles;")
        check(target[0] + " cross-schema denial", denied.returncode != 0 and
              b"ERROR 1142" in denied.stderr or denied.returncode != 0 and
              (b"ERROR 1044" in denied.stderr or b"ERROR 1049" in denied.stderr),
              "other schema query rejected")
    for target in (DEV, TEST):
        apply(target)
        check(target[0] + " initial schema", sql(target, """
            SELECT COUNT(*) FROM information_schema.tables WHERE table_schema=DATABASE()
            AND table_type='BASE TABLE';""") == "34", "34 base tables")
        for label, query, minimum in [
            ("foreign keys", "SELECT COUNT(*) FROM information_schema.table_constraints WHERE constraint_schema=DATABASE() AND constraint_type='FOREIGN KEY';", 1),
            ("non-primary indexes", "SELECT COUNT(DISTINCT table_name,index_name) FROM information_schema.statistics WHERE table_schema=DATABASE() AND index_name<>'PRIMARY';", 1),
            ("unique secondary indexes", "SELECT COUNT(DISTINCT table_name,index_name) FROM information_schema.statistics WHERE table_schema=DATABASE() AND index_name<>'PRIMARY' AND non_unique=0;", 1)]:
            count = int(sql(target, query))
            check(target[0] + " " + label, count >= minimum, str(count))
        columns = sql(target, """
            SELECT table_name,column_name,numeric_precision,numeric_scale
            FROM information_schema.columns WHERE table_schema=DATABASE()
            AND data_type='decimal' ORDER BY 1,2;""").splitlines()
        monetary = [line for line in columns if re.search(r'\t(?:\w*amount|\w*price|\w*cost|\w*total|\w*rate)\t',line)
                    and not re.search(r'\t(?:tax_rate|exchange_rate|extra_km_rate)\t', line)]
        check(target[0]+" money precision", bool(monetary) and
              all(line.endswith("\t12\t2") for line in monetary), f"{len(monetary)} monetary DECIMAL(12,2) columns")
        constraints = sql(target, """
            SELECT DISTINCT table_name,referenced_table_name FROM information_schema.key_column_usage
            WHERE table_schema=DATABASE() AND referenced_table_name IS NOT NULL;""")
        check(target[0]+" relationship coverage", all(re.search(rf'(?m)^{pair}$',constraints) for pair in (
            r'bookings\tcustomers',r'booking_payments\tbookings',r'booking_vehicle_assignments\tvehicles',
            r'booking_vehicle_assignments\tdrivers',r'role_permissions\troles',r'role_permissions\tpermissions'
        )), "booking/customer, payment/booking, vehicle/driver, role/permission")
        objects = sql(target, "SHOW TABLES;").splitlines()
        check(target[0]+" audit and sequence structures", "activity_logs" in objects and
              "booking_sequences" in objects and sql(target, "SHOW INDEX FROM booking_sequences WHERE Key_name='PRIMARY';") != "",
              "Audit and booking sequence tables plus sequence primary key")
        before = fingerprint(target)
        role_count, permissions, options, assignments = map(int,before.split("\t"))
        check(target[0]+" reference seeds", role_count == 6 and min(permissions,options,assignments)>0, before)
        apply(target)
        check(target[0]+" schema and seed rerun", fingerprint(target) == before, before)
        service = target[0]
        require(run("restart",service),service+" restart")
        require(run("up","-d","--wait","--wait-timeout","90",service),service+" health")
        check(service+" persistence after restart", fingerprint(target) == before, before)

if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv)>1 else "verify"
    if mode == "verify":
        verify()
    elif mode in ("dev","test"):
        target = DEV if mode=="dev" else TEST
        apply(target)
        print(f"PASS | {target[0]} | supplied schema and seed applied")
    else:
        raise SystemExit("Usage: python tests/verify_database.py [dev|test|verify]")
