#!/usr/bin/env python3
"""Add Genetics flashcards from notes to genetics-flashcards.js.

Usage:
    python3 tools/add-flashcards.py NOTES.md [genetics-flashcards.js]
    python3 tools/add-flashcards.py --replace NOTES.md [genetics-flashcards.js]

NOTES.md uses the question / answer format:

    ## Topic 4 · Prokaryotes and viruses
    ### Group: Prokaryotic genome
    **Q: question that describes the term without naming it** · Topic 4 · Q18
    **Answer:** the term(s)
    explanation, word for word (- bullets, 1. numbered, **bold**,
    an indented "  - " line is a sub-bullet, a last line
    "Correction: ..." becomes the quiet note, | rows | make a table;
    "**Answer:**" alone on its line means the block under it is the answer)

Text before the first "## Topic" heading is ignored. Each card becomes
{ topic, topicTitle, question, group, prompt, answer, explanation }.

Without --replace, a card whose topic and question text (prompt) are already
in the data file is skipped and reported, so the same notes can be run twice
safely, and new cards are appended at the end of the array (the app sorts by
topic and keeps groups in the order they appear). With --replace, the whole
array is rebuilt from NOTES.md.
"""
import json
import re
import sys

FIELDS = ['topic', 'topicTitle', 'question', 'group', 'prompt', 'answer', 'explanation']

HEADER = '''/* genetics-flashcards.js: flashcards for the Genetics final, by exam topic.
 *
 * window.GENETICS_FLASHCARDS is one flat array. Each card:
 *   topic        exam topic number (1, 2, 3 ...)
 *   topicTitle   topic title shown on the topic list (the app adds "Topic N")
 *   question     exam question label(s) after "Topic N · ", e.g. "Q10" or "Q6 / Topic 3 · Q13"
 *   group        sub-group heading inside the topic
 *   prompt       the front: a question that describes the term without naming it
 *   answer       top of the back, large and bold: the term(s). Empty when the
 *                answer is a table: the table is then the explanation, shown first.
 *   explanation  under the answer, word for word. Light markup: **bold**, lines
 *                starting "- " (bullets) or "1. " (numbered), indented "  - "
 *                sub-bullets, "| a | b |" rows = a table (first row is the
 *                header, "|---|" row skipped), blank line = new paragraph, a last line starting
 *                "Correction:" is shown as a quiet note. May be empty.
 *
 * The answer is never shown on the front or in any list.
 * Add cards with tools/add-flashcards.py; adding Topics 5-19 is a data-only change.
 * Progress is keyed by topic + prompt, so keep a card's prompt unchanged once studied.
 */
window.GENETICS_FLASHCARDS = [
];
'''


def parse(text):
    cards, topic, title, group, cur = [], None, None, None, None

    def close():
        nonlocal cur
        if cur:
            b = cur.pop('_b')
            while b and not b[-1].strip():
                b.pop()
            while b and not b[0].strip():
                b.pop(0)
            if not b or not (b[0].startswith('**Answer:** ') or b[0].strip() == '**Answer:**'):
                sys.exit('Card has no "**Answer:** " line right under its question: ' + cur['prompt'])
            # "**Answer:**" alone on its line: the answer is the block under it
            # (e.g. a table), so it is kept as the explanation and shown first.
            cur['answer'] = b.pop(0)[len('**Answer:**'):].strip()
            while b and not b[0].strip():
                b.pop(0)
            cur['explanation'] = '\n'.join(b)
            cards.append({k: cur[k] for k in FIELDS})
            cur = None

    started = False
    for line in text.split('\n'):
        m = re.match(r'^## Topic (\d+) · (.+)$', line)
        if m:
            close()
            started = True
            topic, title = int(m.group(1)), m.group(2).strip()
            continue
        if not started:
            continue
        m = re.match(r'^### Group: (.+)$', line)
        if m:
            close()
            group = m.group(1).strip()
            continue
        if line.strip() == '---':
            close()
            continue
        m = re.match(r'^\*\*Q: (.+?)\*\* · Topic (\d+) · (.+)$', line)
        if m:
            close()
            if int(m.group(2)) != topic:
                sys.exit('Card is under Topic %s but says Topic %s: %s' % (topic, m.group(2), line))
            if not group:
                sys.exit('Card has no "### Group:" heading above it: ' + line)
            cur = {'topic': topic, 'topicTitle': title, 'question': m.group(3).strip(),
                   'group': group, 'prompt': m.group(1).strip(), '_b': []}
            continue
        if cur is not None:
            cur['_b'].append(line.rstrip())
    close()
    return cards


def main():
    args = sys.argv[1:]
    replace = '--replace' in args
    args = [a for a in args if a != '--replace']
    if not args:
        sys.exit(__doc__)
    notes = open(args[0], encoding='utf-8').read()
    path = args[1] if len(args) > 1 else 'genetics-flashcards.js'
    try:
        data = HEADER if replace else open(path, encoding='utf-8').read()
    except FileNotFoundError:
        data = HEADER

    have = set()
    for m in re.finditer(r'^    topic: (\d+),\n(?:    .*\n)*?    prompt: (".*"),$', data, re.M):
        have.add((int(m.group(1)), json.loads(m.group(2))))

    new, skipped = [], []
    for c in parse(notes):
        (skipped if (c['topic'], c['prompt']) in have else new).append(c)
        have.add((c['topic'], c['prompt']))

    if new or replace:
        block = []
        for c in new:
            block.append('  {')
            for k in FIELDS:
                block.append('    %s: %s,' % (k, json.dumps(c[k], ensure_ascii=False)))
            block.append('  },')
        end = data.rstrip().rfind('];')
        if end < 0:
            sys.exit('Could not find the end of the array in ' + path)
        data = data[:end] + ''.join(l + '\n' for l in block) + data[end:]
        open(path, 'w', encoding='utf-8').write(data)

    print('%s %d card(s)' % ('wrote' if replace else 'added', len(new)))
    for c in new:
        print('  + Topic %d · %s · %s' % (c['topic'], c['group'], c['question']))
    for c in skipped:
        print('  = already there: Topic %d · %s' % (c['topic'], c['prompt'][:70]))


if __name__ == '__main__':
    main()
