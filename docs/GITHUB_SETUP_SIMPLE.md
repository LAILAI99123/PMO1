# GitHub setup simple

## Required token permission

Use a fine-grained personal access token limited to your repo only.

Repository permission required:

- Contents: Read and write

The app uses GitHub REST API to read and update JSON files under `data/` and `schema/`.

## Recommended repo structure

```
data/
schema/
web/
README_START_HERE.md
```

## What not to do

Do not save your token inside code or commit it to GitHub.
