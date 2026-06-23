# PMO GitHub Web Simulator Pack

## Fastest way to use

1. Copy all folders/files into your GitHub repo.
2. Enable GitHub Pages or open the app locally.
3. Create a GitHub fine-grained token for this repo only.
4. Give it Repository permission: Contents = Read and Write.
5. Open `web/index.html`, go to **GitHub Sync**, enter owner/repo/branch/token, then click **Save & Load GitHub Data**.

## Local preview

Double-click:

`START_LOCAL_PREVIEW.bat`

Then double-click:

`OPEN_WEB_SIMULATOR.bat`

## How update works

- Data lives in `data/*.json`.
- Schema lives in `schema/*.json`.
- Nothing updates until you press **Commit Update to GitHub**.
- Each update creates an audit entry in `data/audit_log.json`.
- Do not put your GitHub token into the repo. Paste it only inside the app screen.

## Important

This is the simple version. It uses GitHub API directly from your browser. Use it for your own private simulator or private repo. For multi-user company use, build a backend later.
