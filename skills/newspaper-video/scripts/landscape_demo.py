#!/usr/bin/env python3
"""Synthetic 16:9 widescreen coverage from landscape-presets.json, separate from editorial production."""
import argparse, copy, hashlib, json, shutil
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT / 'scripts') not in sys.path:
    sys.path.insert(0, str(ROOT / 'scripts'))
from motion_gate import collage_active_window


def timeline():
    catalog = json.loads((ROOT / 'references/landscape-presets.json').read_text())
    boards = {
        item['name']: item['spec']
        for item in json.loads((ROOT / 'references/reference-boards-fixtures.json').read_text())['fixtures']
    }
    scenes = []
    cursor = 0
    for preset in catalog['fixtures']:
        duration = preset['durationFrames']
        collage = copy.deepcopy(preset['collage'])
        for node in collage['nodes']:
            if node['kind'] == 'board':
                key = preset['boardFixtures'][node['id']]
                node['spec'] = copy.deepcopy(boards[key])
                node['spec'].update(copy.deepcopy(preset.get('boardOverrides', {}).get(node['id'], {})))
        scenes.append({
            'id': preset['id'],
            'start': cursor,
            'end': cursor + duration,
            'title': '',
            'kicker': '',
            'kind': 'story',
            'collage': collage,
            'captions': [{
                'start': cursor,
                'end': cursor + duration,
                'text': f"Synthetic 16:9 preset · {collage['preset']}",
                'translation': '横屏合成版式验证，非真实节目内容',
            }],
        })
        cursor += duration
    brand_start = cursor
    for i in range(3):
        start = brand_start + i * 90
        scenes.append({'id': f'brand-{i}', 'kind': 'brand', 'start': start, 'end': start + 90, 'title': '', 'kicker': '', 'captions': []})
    transitions = [
        # Content-to-content wipe between settled photo scene (0..150, settles at 38) and table scene (150..300, rows start at 170)
        {'id': 'content-wipe', 'effect': 'color-wipe', 'start': 135, 'cut': 150, 'end': 165, 'color': '#b92729'},
        {'id': 'wide-wipe', 'effect': 'color-wipe', 'start': brand_start + 75, 'cut': brand_start + 90, 'end': brand_start + 105, 'color': '#b92729'},
        {'id': 'wide-iris', 'effect': 'iris', 'start': brand_start + 165, 'cut': brand_start + 180, 'end': brand_start + 195, 'color': '#22211f'},
    ]
    return {
        'format': 'landscape',
        'masthead': 'BROADSHEET FIELD NOTES',
        'eyebrow': 'SYNTHETIC 16:9 CATALOG',
        'brandProfile': 'swaintalk-v1',
        'scenes': scenes,
        'transitions': transitions,
    }


def create(dest):
    dest = Path(dest).expanduser().resolve()
    if dest.exists():
        raise ValueError('Destination already exists; choose a new fixture directory')
    shutil.copytree(ROOT / 'assets/template', dest, ignore=shutil.ignore_patterns('node_modules', 'out', '__pycache__'))
    shutil.copytree(ROOT / 'assets/sfx', dest / 'public/sfx', dirs_exist_ok=True)
    data = timeline()
    p = dest / 'src/timeline.json'
    p.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
    events = []
    for s in data['scenes']:
        if s.get('collage'):
            aw = collage_active_window(s)
            events.append({
                'id': s['id'] + ':collage',
                'effect': 'collage',
                'start': s['start'],
                'settle': s['end'] - 1,
                'active_window': aw,
                'end': s['end'],
                'bbox': [0, 0, 1920, 1080],
                'focus': True,
                'meaning': 'Synthetic landscape coverage · ' + s['collage']['preset'],
                'sound': {'kind': 'none', 'reason': 'Silent geometry fixture'},
                'child_sounds': s['collage'].get('sounds', []),
            })
    events.extend(
        {
            'id': t['id'],
            'effect': t['effect'],
            'start': t['start'],
            'settle': t['end'] - 1,
            'end': t['end'],
            'bbox': [0, 0, 1920, 1080],
            'focus': True,
            'meaning': 'Landscape transition coverage',
            'sound': {'kind': 'none', 'reason': 'Silent geometry fixture'},
        }
        for t in data['transitions']
    )
    total_frames = data['scenes'][-1]['end']
    (dest / 'motion-plan.json').write_text(
        json.dumps(
            {
                'format': 'landscape',
                'duration_frames': total_frames,
                'timeline_sha256': hashlib.sha256(p.read_bytes()).hexdigest(),
                'events': events,
            },
            indent=2,
        )
        + '\n'
    )
    (dest / 'FIXTURE.md').write_text(
        'Synthetic silent 16:9 widescreen fixture (12 landscape presets + brand/transition checks). '
        'No narration, factual claims, music or sensory approval. Production must use approved script and normal gates.\n'
    )
    return dest


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('destination')
    a = p.parse_args()
    print(create(a.destination))
