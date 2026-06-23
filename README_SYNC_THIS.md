# PMO1 Current Live Data Sync Pack

Generated for GitHub Web Simulator live JSON register.

## Copy target
Copy the `data` and `schema` folders in this pack into the ROOT of your GitHub repo `PMO1`, replacing the existing folders.

Expected repo structure after copy:

```
PMO1/
  data/
    act_register.json
    milestone_register.json
    team_messages.json
    raid_register.json
    audit_log.json
    project_state.json
  schema/
    act_schema.json
    milestone_schema.json
    workbook_schema.json
    dropdowns.json
  web/
    index.html
```

## Important rule
This pack does not contain your GitHub token. Do not commit tokens.

## Live / instance access meaning
After these JSON files are committed and pushed to GitHub, the Web Simulator reads the GitHub JSON files as the live instance source. Updates done inside the Web Simulator with `Commit Update to GitHub` write back to these JSON files.

ChatGPT cannot directly push to your GitHub from this chat unless a GitHub connector/API with credentials is available, so this pack is the concrete sync payload to put into your repo.
