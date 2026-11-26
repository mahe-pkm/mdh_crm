from pathlib import Path
import json
import subprocess
import urllib.error
import urllib.request

def run(*args, data=None, success=True):
    output = subprocess.run(args,input=data,capture_output=True)
    if success:
        output.check_returncode()
    return output.stdout.decode('utf-8').strip()

def compose(*args, data=None):
    return run('docker','compose','--profile','test',*args,data=data)

compose('config','--quiet')
services = [json.loads(line) for line in compose('ps','--format','json').splitlines()]
expected = {'app','db','db-test'}
assert {row['Service'] for row in services} == expected
assert all(row['State']=='running' and row['Health']=='healthy' for row in services)
for row in services:
    ports = [port for port in (row.get('Publishers') or []) if port.get('PublishedPort')]
    if row['Service']=='app':
        assert len(ports)==1 and ports[0]['URL']=='127.0.0.1' and ports[0]['TargetPort']==80
        host_port=ports[0]['PublishedPort']
    else:
        assert not ports
print('PASS | Compose services healthy | app binds loopback only; development and test MySQL lack host port bindings')
test_net = json.loads(run('docker','network','inspect','mdh-crm_test'))[0]
assert test_net['Internal'] and {x['Name'] for x in test_net['Containers'].values()}=={'mdh-crm-db-test-1'}
print('PASS | Test network has only db-test and is internal')
mounts = json.loads(run('docker','inspect','--format','{{json .Mounts}}','mdh-crm-app-1'))
assert sum(mount['Destination']=='/var/www/html/prototype' and mount['Type']=='bind' and not mount['RW']
           for mount in mounts)==1
base = f'http://127.0.0.1:{host_port}' 
for path in ('/prototype/','/prototype/assets/prototype.js','/prototype/assets/prototype.css',
             '/prototype/assets/bootstrap-5.3.3.min.css'):
    with urllib.request.urlopen(base+path) as result:
        assert result.status == 200
        if path=='/prototype/':
            assert result.read() == Path('prototype/index.html').read_bytes()
for path in ('/source/MANIFEST-SHA256.json','/.env','/tests/verify_database.py'):
    try:
        urllib.request.urlopen(base+path)
    except urllib.error.HTTPError as error:
        assert error.code in (403,404)
    else:
        raise AssertionError(f'{path} must not be served')
print('PASS | HTTP and read-only prototype bind mount | served HTML matches working copy; private paths unavailable')
data = dict(line.split('=',1) for line in Path('.env').read_text().splitlines() if '=' in line)
code = ('$pdo = new PDO("mysql:host=db;dbname=mdh_booking;charset=utf8mb4", '
        '"mdh_dev", trim(stream_get_contents(STDIN))); '
        'echo $pdo->query("SELECT DATABASE()")->fetchColumn();')
assert compose('exec','-T','app','php','-r',code,data=data['MDH_DB_PASSWORD'].encode())=='mdh_booking'
print('PASS | PHP PDO connects to the development MySQL service over Compose DNS')
print(compose('exec','-T','app','php','-v').splitlines()[0])
print(compose('exec','-T','app','apache2','-v').splitlines()[0])
print(compose('exec','-T','app','composer','--version').splitlines()[0])
