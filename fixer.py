import re

with open("backend/api/endpoints/stream.py", "r") as f:
    text = f.read()

# Fix the broken f-string literals in `stream.py`
# Specifically replacing:
# yield f"data: {{json.dumps({{'step': 'agent_start', 'agent': 'vendor_scanner'}})}}\n\n"
# OR
# yield f"data: {{json.dumps({{'step': 'agent_start', 'agent': 'vendor_scanner'}})}}
#
# "

# A regex to match ALL variations of broken data yield strings:
text = re.sub(r'yield\s+f"data:\s*\{\{json\.dumps\(\{\{([^}]+)\}\}\)\}\}\n*"', 
              r'yield f"data: {json.dumps({\1})}\\n\\n"', text)

text = re.sub(r'yield\s+f"data:\s*\{\{json\.dumps\(\{\{([^}]+)\}\}\)\}\}\r?\n\r?\n"', 
              r'yield f"data: {json.dumps({\1})}\\n\\n"', text)

# Just in case some have literal \n inside strings in the code block:
text = text.replace('markdown = "Evaluating historical performance metrics...\n\n"', r'markdown = "Evaluating historical performance metrics...\n\n"')

with open("backend/api/endpoints/stream.py", "w") as f:
    f.write(text)

print("Fixed stream.py format")
