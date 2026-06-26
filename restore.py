import json
import re

transcript_path = r"C:\Users\asus\.gemini\antigravity-ide\brain\08e2183d-415f-4682-b105-c7ab5a881192\.system_generated\logs\transcript.jsonl"
target_file = r"c:\Users\asus\Desktop\Dashboard\my-app\src\pages\Transaction\TransactionManagement.jsx"

content_to_write = None

with open(transcript_path, 'r', encoding='utf-8') as f:
    for line in f:
        try:
            step = json.loads(line)
            if step.get("type") == "TOOL_RESPONSE" and "TransactionManagement.jsx" in step.get("content", "") and "Total Lines: 364" in step.get("content", ""):
                # We found the step. Let's parse the content.
                raw_text = step["content"]
                
                # Split and find lines starting with digits and colon
                extracted_lines = []
                for text_line in raw_text.splitlines():
                    match = re.match(r"^(\d+):\s(.*)$", text_line)
                    if match:
                        extracted_lines.append(match.group(2))
                
                if len(extracted_lines) == 364:
                    content_to_write = "\n".join(extracted_lines) + "\n"
        except Exception as e:
            pass

if content_to_write:
    with open(target_file, 'w', encoding='utf-8') as out:
        out.write(content_to_write)
    print("Successfully restored TransactionManagement.jsx (364 lines)")
else:
    print("Failed to find or parse the original file content.")
