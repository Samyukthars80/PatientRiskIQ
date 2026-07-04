import re

def trace_div_matching():
    with open('frontend/src/components/Member360.jsx', 'r', encoding='utf-8', errors='ignore') as f:
        content = f.read()
        
    lines = content.split('\n')
    stack = []
    
    for i, line in enumerate(lines):
        # find opens and closes
        opens = [(m.start(), 'open') for m in re.finditer(r'<div\b', line)]
        closes = [(m.start(), 'close') for m in re.finditer(r'</div>', line)]
        events = sorted(opens + closes)
        
        for pos, event in events:
            if event == 'open':
                stack.append((i + 1, line.strip()[:60]))
            else:
                if stack:
                    open_line, snippet = stack.pop()
                    # Print only matches that span across lines
                    if open_line != i + 1:
                        print(f"Matched: Line {open_line:3d} ({snippet}) -> Closed on Line {i + 1}")
                else:
                    print(f"Extra closing </div> on line {i + 1}: {line.strip()[:60]}")

if __name__ == '__main__':
    trace_div_matching()
