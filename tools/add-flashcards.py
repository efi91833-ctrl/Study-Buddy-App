#!/usr/bin/env python3
"""Add or replace Genetics flashcards in genetics-flashcards.js, keeping progress.

Usage:
    python3 tools/add-flashcards.py NOTES.md [genetics-flashcards.js]
    python3 tools/add-flashcards.py --replace NOTES.md [genetics-flashcards.js]
    python3 tools/add-flashcards.py --replace --links LINKS.json NOTES.md [genetics-flashcards.js]

NOTES.md uses the question / answer format:

    ## Topic 4 · Prokaryotes and viruses
    ### Group: Prokaryotic genome
    **Q: question that describes the term without naming it** · Topic 4 · Q18
    **Answer:** the term(s)
    explanation, word for word (- bullets, 1. numbered, **bold**, *italic*,
    an indented "  - " line is a sub-bullet, "| a | b |" rows make a table,
    a last line "Correction: ..." becomes the quiet note;
    "**Answer:**" alone on its line means the block under it is the answer)

Text before the first "## Topic" heading is ignored, and " (new cards)" after a
topic title is dropped. Each card becomes
{ id, topic, topicTitle, question, group, prompt, answer, explanation, was }.

KEEPING PROGRESS. The app saves progress and flags under each card's `id`,
which never changes. When a front (prompt) is reworded, the card keeps its id
and the old front goes into `was`, so the app can also move over progress that
was saved under the old front.

Without --replace, cards whose topic and front are already there (as prompt or
in `was`) are skipped, and new cards are appended with new ids.

With --replace, the whole set is rebuilt from NOTES.md, and every new card is
matched to an existing card of the same topic so it keeps its id:
  1. same front (or the front is one of its old fronts),
  2. a link from LINKS.json: {"<topic>|<new front>": "<old front>"},
  3. the same answer (only when that answer is unique in the topic),
  4. clearly similar answer and explanation (reported with "?", so check it).
Anything else gets a new id. The report lists reworded, new and removed
cards: read it before committing, and add links for any wrong or missing match.
"""
import hashlib
import json
import re
import sys

FIELDS = ['id', 'topic', 'topicTitle', 'question', 'group', 'prompt', 'answer', 'explanation', 'was']

HEADER = '''/* genetics-flashcards.js: flashcards for the Genetics final, by exam topic.
 *
 * window.GENETICS_FLASHCARDS is one flat array. Each card:
 *   id           permanent id. Progress and flags are saved under it, so it
 *                must never change, even when the card's text is rewritten.
 *   topic        exam topic number (1, 2, 3 ...)
 *   topicTitle   topic title shown on the topic list (the app adds "Topic N")
 *   question     exam question label(s) after "Topic N · ", e.g. "Q10" or "Q6 / Topic 3 · Q13"
 *   group        sub-group heading inside the topic
 *   prompt       the front: a question that describes the term without naming it
 *   answer       top of the back, large and bold: the term(s). Empty when the
 *                answer is a block (a table or a list): it is then the explanation, shown first.
 *   explanation  under the answer, word for word. Light markup: **bold**, *italic*,
 *                lines starting "- " (bullets) or "1. " (numbered), indented "  - "
 *                sub-bullets, "| a | b |" rows = a table (first row is the
 *                header, "|---|" row skipped), blank line = new paragraph, a last
 *                line starting "Correction:" is shown as a quiet note. May be empty.
 *   was          (optional) earlier fronts of this card. Progress saved under an
 *                old front is moved to the id when the app loads.
 *
 * The answer is never shown on the front or in any list.
 * Add or replace cards only with tools/add-flashcards.py, which keeps every id.
 */
window.GENETICS_FLASHCARDS = [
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
            # (a table or a list), so it is kept as the explanation and shown first.
            cur['answer'] = b.pop(0)[len('**Answer:**'):].strip()
            while b and not b[0].strip():
                b.pop(0)
            cur['explanation'] = '\n'.join(b)
            cards.append(cur)
            cur = None

    started = False
    for line in text.split('\n'):
        m = re.match(r'^## Topic (\d+) · (.+?)(?: \(new cards\))?\s*$', line)
        if m:
            close()
            started = True
            topic, title = int(m.group(1)), m.group(2).strip()
            continue
        if not started:
            continue
        # A top-level "# ..." heading starts other text (for example the
        # instructions of the next file): it ends the card and the cards.
        if re.match(r'^# ', line):
            close()
            started = False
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


def read_cards(path):
    """Read the cards back out of genetics-flashcards.js (as this tool writes it)."""
    try:
        data = open(path, encoding='utf-8').read()
    except FileNotFoundError:
        return []
    cards = []
    for block in re.findall(r'^  \{\n(.*?)\n  \},$', data, re.M | re.S):
        c = {}
        for m in re.finditer(r'^    (\w+): (.*),$', block, re.M):
            c[m.group(1)] = json.loads(m.group(2))
        cards.append(c)
    return cards


def write_cards(path, cards):
    out = [HEADER]
    for c in cards:
        out.append('  {\n')
        for k in FIELDS:
            if k == 'was' and not c.get('was'):
                continue
            out.append('    %s: %s,\n' % (k, json.dumps(c[k], ensure_ascii=False)))
        out.append('  },\n')
    out.append('];\n')
    open(path, 'w', encoding='utf-8').write(''.join(out))


def new_id(c, taken):
    base = hashlib.sha1(('%s|%s' % (c['topic'], c['prompt'])).encode('utf-8')).hexdigest()
    for i in range(0, len(base) - 8):
        cid = 'g' + base[i:i + 8]
        if cid not in taken:
            taken.add(cid)
            return cid
    raise SystemExit('could not make a unique id')


def norm(s):
    return re.sub(r'[^a-z0-9α-ωθ]+', ' ', (s or '').lower().replace('**', '')).strip()


def overlap(a, b):
    A = {w for w in norm(a).split() if len(w) > 2}
    B = {w for w in norm(b).split() if len(w) > 2}
    return len(A & B) / max(1, min(len(A), len(B)))


def fronts(c):
    return [c['prompt']] + list(c.get('was') or [])


def main():
    args = sys.argv[1:]
    replace = '--replace' in args
    links = {}
    if '--links' in args:
        i = args.index('--links')
        links = json.load(open(args[i + 1], encoding='utf-8'))
        del args[i:i + 2]
    args = [a for a in args if a != '--replace']
    if not args:
        sys.exit(__doc__)
    notes = parse(open(args[0], encoding='utf-8').read())
    path = args[1] if len(args) > 1 else 'genetics-flashcards.js'
    old = read_cards(path)
    taken = {c['id'] for c in old if c.get('id')}
    for c in old:                                     # older files had no ids yet
        if not c.get('id'):
            c['id'] = new_id(c, taken)

    if not replace:
        have = {(c['topic'], f) for c in old for f in fronts(c)}
        new = []
        for c in notes:
            if (c['topic'], c['prompt']) in have:
                print('  = already there: Topic %d · %s' % (c['topic'], c['prompt'][:70]))
                continue
            have.add((c['topic'], c['prompt']))
            c['id'] = new_id(c, taken)
            c['was'] = []
            new.append(c)
        write_cards(path, old + new)
        print('added %d card(s)' % len(new))
        for c in new:
            print('  + Topic %d · %s · %s' % (c['topic'], c['group'], c['question']))
        return

    # --replace: rebuild the set, each card keeping its id
    free = list(old)
    reworded, by_content, fresh = [], [], []

    def take(o, c, how):
        free.remove(o)
        c['id'] = o['id']
        c['was'] = list(dict.fromkeys(f for f in fronts(o) if f != c['prompt']))
        if how == 'content':
            by_content.append((c, o['prompt']))
        elif how:
            reworded.append((c, how))

    pending = []
    for c in notes:                                   # 1. same front, or one of its old fronts
        o = next((o for o in free if o['topic'] == c['topic'] and c['prompt'] in fronts(o)), None)
        if o:
            take(o, c, None)
        else:
            pending.append(c)
    rest = []
    for c in pending:                                 # 2. explicit links
        target = links.get('%d|%s' % (c['topic'], c['prompt']))
        o = next((o for o in free if o['topic'] == c['topic'] and target in fronts(o)), None) if target else None
        if o:
            take(o, c, 'link')
        else:
            rest.append(c)
    pending, rest = rest, []
    for c in pending:                                 # 3. same answer, unique in the topic
        a = norm(c['answer'])
        same = [o for o in free if o['topic'] == c['topic'] and a and norm(o['answer']) == a]
        twins = [x for x in pending if x['topic'] == c['topic'] and norm(x['answer']) == a]
        if len(same) == 1 and len(twins) == 1:
            take(same[0], c, 'same answer')
        else:
            rest.append(c)
    pairs = []                                        # 4. clearly similar content
    for c in rest:
        for o in free:
            if o['topic'] == c['topic']:
                s = (0.6 * overlap(c['answer'] or c['explanation'], o['answer'] or o['explanation'])
                     + 0.4 * overlap(c['explanation'], o['explanation']))
                pairs.append((s, c, o))
    pairs.sort(key=lambda p: -p[0])
    done = []
    for s, c, o in pairs:
        if s < 0.6 or any(c is d for d in done) or o not in free:
            continue
        done.append(c)
        take(o, c, 'content')
    for c in rest:
        if not any(c is d for d in done):
            c['id'] = new_id(c, taken)
            c['was'] = []
            fresh.append(c)

    write_cards(path, notes)
    print('wrote %d card(s): %d kept their front, %d reworded (progress kept), %d new, %d removed'
          % (len(notes), len(notes) - len(reworded) - len(by_content) - len(fresh),
             len(reworded) + len(by_content), len(fresh), len(free)))
    for c, how in reworded:
        print('  ~ Topic %d · reworded (%s): %s' % (c['topic'], how, c['prompt'][:70]))
    for c, o in by_content:
        print('  ? Topic %d · CHECK, matched by content: %s  <=  %s' % (c['topic'], c['prompt'][:60], o[:60]))
    for c in fresh:
        print('  + Topic %d · new card: %s' % (c['topic'], c['prompt'][:70]))
    for o in free:
        print('  - Topic %d · removed (its progress is dropped): %s' % (o['topic'], o['prompt'][:70]))


if __name__ == '__main__':
    main()
