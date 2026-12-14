#!/usr/bin/env python3
"""
Script to fix AVR template data:
1. Move text from DESCRIPTION to REQUIRED for all data rows (except headers)
2. Keep DESCRIPTION empty for data rows
3. Ensure proposedGuaranteed is "Harus diisi oleh vendor"
"""

import re

with open('prisma/avr-template-data.cjs', 'r', encoding='utf-8') as f:
    content = f.read()

lines = content.split('\n')
new_lines = []

for line in lines:
    # Skip comments and header rows (ids ending in -0)
    if line.strip().startswith('//') or '-0"' in line:
        new_lines.append(line)
        continue
    
    if 'unit:' in line and 'required:' in line and 'proposedGuaranteed:' in line:
        desc_match = re.search(r'description:\s*"([^"]*)"', line)
        req_match = re.search(r'required:\s*"([^"]*)"', line)
        
        if desc_match and req_match:
            desc_value = desc_match.group(1)
            req_value = req_match.group(1)
            
            if desc_value and req_value in ['Yes', 'No'] or req_value.isdigit():
                line = line.replace(f'description: "{desc_value}"', 'description: ""')
                line = line.replace(f'required: "{req_value}"', f'required: "{desc_value}"')
        
        line = re.sub(r'proposedGuaranteed:\s*""', 'proposedGuaranteed: "Harus diisi oleh vendor"', line)
    
    new_lines.append(line)

with open('prisma/avr-template-data.cjs', 'w', encoding='utf-8') as f:
    f.write('\n'.join(new_lines))

print("✅ AVR template data fixed!")
print("- Moved text from DESCRIPTION to REQUIRED for data rows")
print("- Set proposedGuaranteed to 'Harus diisi oleh vendor'")
