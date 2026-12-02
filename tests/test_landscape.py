import copy, hashlib, importlib.util, json, pathlib, tempfile, unittest

ROOT = pathlib.Path(__file__).resolve().parents[1] / 'skills/newspaper-video'


def load(name, subdir='scripts'):
    s = importlib.util.spec_from_file_location(name, ROOT / subdir / f'{name}.py')
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


class Landscape(unittest.TestCase):
    def test_fixture_plan_and_format_binding(self):
        with tempfile.TemporaryDirectory() as d:
            root = load('landscape_demo').create(pathlib.Path(d) / 'fixture')
            p = json.loads((root / 'motion-plan.json').read_text())
            timeline = json.loads((root / 'src/timeline.json').read_text())
            g = load('motion_gate')
            assets = load('validate_collage_assets', 'assets/template')
            structure = load('validate_motion_structure', 'assets/template')
            self.assertEqual(len([s for s in timeline['scenes'] if s.get('collage')]), 12)
            self.assertEqual(assets.check(timeline, root), [])
            self.assertEqual(structure.check(timeline, root), [])
            self.assertEqual(g.check(p, root), [])
            self.assertEqual(g.check_timeline(p, root / 'src/timeline.json'), [])
            p['format'] = 'portrait'
            self.assertTrue(g.check(p, root))
            self.assertIn('plan/timeline format mismatch', g.check_timeline(p, root / 'src/timeline.json'))

    def test_collage_transition_rejects_active_child_motion_and_spoofed_window(self):
        with tempfile.TemporaryDirectory() as d:
            root = load('landscape_demo').create(pathlib.Path(d) / 'fixture')
            tpath = root / 'src/timeline.json'
            timeline = json.loads(tpath.read_text())
            plan = json.loads((root / 'motion-plan.json').read_text())
            g = load('motion_gate')
            # Spoofed active_window is caught by check_timeline
            bad_plan = copy.deepcopy(plan)
            bad_plan['events'][0]['active_window'] = [0, 10]
            self.assertTrue(any('active_window' in e for e in g.check_timeline(bad_plan, tpath)))
            # Actual child motion overlapping content-wipe (135..165) is caught
            timeline['scenes'][0]['collage']['nodes'][2]['settle'] = 140
            tpath.write_text(json.dumps(timeline))
            plan['events'][0]['active_window'] = g.collage_active_window(timeline['scenes'][0])
            plan['timeline_sha256'] = hashlib.sha256(tpath.read_bytes()).hexdigest()
            self.assertTrue(any('concurrent moving focus' in e for e in g.check(plan, root)))
            self.assertTrue(any('transition overlaps actual collage child motion' in e for e in g.check_timeline(plan, tpath)))

    def test_landscape_motion_structure_bounds(self):
        with tempfile.TemporaryDirectory() as d:
            root = load('landscape_demo').create(pathlib.Path(d) / 'fixture')
            structure = load('validate_motion_structure', 'assets/template')
            data = {
                'format': 'landscape',
                'masthead': 'TEST',
                'eyebrow': 'TEST',
                'scenes': [{
                    'id': 'wide-motion',
                    'start': 0,
                    'end': 180,
                    'title': 'Headline',
                    'kicker': 'Kicker',
                    'captions': [],
                    'motion': [
                        {'id': 'tint', 'effect': 'chapter-tint', 'start': 0, 'end': 90, 'box': [0, 0, 1920, 1080], 'data': {'color': '#afc9d2', 'opacity': 0.18, 'at': 5, 'duration': 12}},
                        {'id': 'wide-split', 'effect': 'split', 'start': 0, 'end': 180, 'box': [160, 236, 1600, 640], 'data': {'left': {'title': 'A', 'detail': 'Left'}, 'right': {'title': 'B', 'detail': 'Right'}, 'relation': 'VS', 'meaning': 'Compare', 'atLeft': 0, 'settleLeft': 15, 'atRight': 18, 'settleRight': 34, 'atRelation': 40, 'settleRelation': 56}},
                    ],
                }],
            }
            self.assertEqual(structure.check(data, root), [])
            bad = copy.deepcopy(data)
            bad['scenes'][0]['motion'][1]['box'] = [160, 260, 1600, 650]
            self.assertTrue(any('y130..895' in e for e in structure.check(bad, root)))

    def test_unknown_format_rejected(self):
        self.assertEqual(load('motion_gate').check({'format': 'square'}, pathlib.Path('.')), ['Unknown format'])
