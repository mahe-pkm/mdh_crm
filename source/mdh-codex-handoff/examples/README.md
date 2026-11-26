# Starter configuration examples

- `.env.example` is a placeholder only. Copy it to `.env` in the generated application workspace and replace every secret/contact placeholder.
- `composer.json` is the recommended dependency starting point. Codex may adjust versions to the compatible stable releases available in the implementation environment, but must preserve the PHP 8.2+ baseline and the agreed light PHP architecture.
- `.gitignore` prevents common secrets, vendor files, logs, backups and private documents from being committed.

Never commit a real `.env` file or production credentials.
