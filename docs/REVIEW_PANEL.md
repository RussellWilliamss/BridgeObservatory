# Execution feedback and setup failures

## Successful setup: execution review

Start npm run platform, wait for a completed diagnostic cycle and open http://127.0.0.1:4173/review.

Required: a completed Run ID selected from local history, a matching review basis, review steps, at least 20 characters describing observed behavior, and at least one answered contract topic. Source-code-only feedback is not accepted by this execution form. Partial topic reviews remain possible.

The JSON has schemaVersion 2 and kind execution-review. It includes the selected run mode, timestamps, configuration fingerprint and observations. A failed diagnostic cycle can be reviewed if it completed and produced a run record. Expected behavior and reviewer/team names are optional.

If history cannot be loaded or no completed run exists, execution export is blocked. Run IDs connect feedback to stored records; they do not prove a human ran the app or inspected its dashboard. A self-hosted file can be edited. These rules improve review completeness rather than authenticate reviewer actions.

## Blocked setup: independent failure report

If installation or startup fails, open web/startup-failure.html directly in a browser from the extracted project. It works without dependencies, Node.js, a server, modules or network access. The same form is served at /startup-failure when the server works.

Required: failing stage, operating system, Node.js version (or unavailable), failing command and error output. A Run ID is not required and no completed-run evidence is claimed. Optional fields include npm version and notes. Scrub sensitive logs before download.

This JSON has schemaVersion 2 and kind installation-failure. It is not accepted as an execution review.

## Export and validation

Both forms download JSON or Markdown locally. Nothing is uploaded or stored on the server. Return the downloaded file through the existing integration group. Unsaved answers are lost when the page closes.

Validate either JSON type with npm run feedback:validate -- PATH_TO_FILE. Version 1 source-code-only feedback remains historical feedback; it does not satisfy the new execution review requirements and should be re-exported using the appropriate form.

The standalone page is generated from web/failure-model.js and web/failure-ui.js by npm run feedback:build. Commit the generated HTML so reviewers with broken setup can use it. Package generation rebuilds it automatically.
