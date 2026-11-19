import unittest,importlib.util,pathlib,tempfile,json
ROOT=pathlib.Path(__file__).resolve().parents[1]/'skills/newspaper-video'
def load(name):
 s=importlib.util.spec_from_file_location(name,ROOT/'scripts'/f'{name}.py');m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
class Landscape(unittest.TestCase):
 def test_fixture_plan_and_format_binding(self):
  with tempfile.TemporaryDirectory() as d:
   root=load('landscape_demo').create(pathlib.Path(d)/'fixture');p=json.loads((root/'motion-plan.json').read_text());g=load('motion_gate')
   self.assertEqual(g.check(p,root),[]);self.assertEqual(g.check_timeline(p,root/'src/timeline.json'),[])
   p['format']='portrait';self.assertTrue(g.check(p,root));self.assertIn('plan/timeline format mismatch',g.check_timeline(p,root/'src/timeline.json'))
 def test_unknown_format_rejected(self):
  self.assertEqual(load('motion_gate').check({'format':'square'},pathlib.Path('.')),['Unknown format'])
