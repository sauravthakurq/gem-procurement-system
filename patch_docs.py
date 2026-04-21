import re
with open("/Users/sauravthakur/Desktop/untitled folder 3/gem-procurement-system/backend/api/endpoints/documents.py", "r") as f:
    content = f.read()

# We will add an SSE endpoint /upload/stream that uses yield
# This is complex to inject perfectly with regex, so we'll just write a script to append it.
