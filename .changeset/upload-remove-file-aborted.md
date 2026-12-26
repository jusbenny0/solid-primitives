---
"@solid-primitives/upload": patch
---

createFileUploader: `removeFile` during an upload now marks the other in-flight files as `"aborted"`. They used to stay `"uploading"` after their requests were aborted.
