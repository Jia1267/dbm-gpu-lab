"""Convert one benchmark-script HTML report (e.g. gpu_vps_a4000.html) into src/data/measured/<gpu>.json.

Usage: python scripts/report-to-json.py <report.html> <gpu-id>
Parses the report's tables by section id (s01 LLM, s02 NVENC, s03 Blender, s04 Diffusers, s06 ComfyUI)
and the hardware card. Review flags for suspicious rows are added by FLAGS below, not guessed per run.
"""
import html, json, re, sys
from html.parser import HTMLParser

src, gpu = sys.argv[1], sys.argv[2]
text = open(src, encoding='utf-8').read()


class Tables(HTMLParser):
    """Collect tables as lists of rows of cell text, grouped by enclosing <section id>."""
    def __init__(self):
        super().__init__(); self.sec = None; self.out = {}; self.cell = None; self.row = None; self.tab = None

    def handle_starttag(self, t, a):
        a = dict(a)
        if t == 'section': self.sec = a.get('id')
        elif t == 'table': self.tab = []
        elif t == 'tr': self.row = []
        elif t in ('td', 'th'): self.cell = ''

    def handle_endtag(self, t):
        if t in ('td', 'th') and self.cell is not None: self.row.append(' '.join(self.cell.split())); self.cell = None
        elif t == 'tr' and self.row is not None: self.tab.append(self.row); self.row = None
        elif t == 'table' and self.tab is not None: self.out.setdefault(self.sec, []).append(self.tab); self.tab = None

    def handle_data(self, d):
        if self.cell is not None: self.cell += d


p = Tables(); p.feed(text); T = p.out
num = lambda s: float(s.replace(',', ''))
meta = dict(re.findall(r'<span>([^:<]+): <b>([^<]+)</b>', text))
date = re.search(r'生成时间: (\d{4}-\d\d-\d\d) (\d\d:\d\d)', text)


def rows(tab):
    head, *body = tab
    return [dict(zip(head, r)) for r in body]


def skipped(sec):
    tabs = T.get(sec, [])
    out = []
    for tab in tabs:
        if tab[0][:2] == ['GPU', '引擎 / 组件']:
            for r in rows(tab):
                out.append({'engine': r['引擎 / 组件'], 'target': r['模型 / 目标'], 'status': r['状态'],
                            'reason': re.sub(r'\(Request ID:[^)]*\)\s*', '', r['原因'])[:220]})
    return out


def first(sec, col):
    return next((t for t in T.get(sec, []) if col in t[0]), None)


d = {
    'run': {'id': f'{gpu}-{date.group(1)}', 'date': date.group(1), 'time_utc': date.group(2), 'gpu': gpu,
            'vram_gb': int(meta['VRAM'].split()[0]), 'cc': meta['CC'], 'driver': meta['Driver'],
            'power_limit_w': float(meta['Power Limit'].split()[0]), 'caps': meta.get('Capabilities', ''),
            'source': 'DBM benchmark script HTML report',
            'missing': ['software versions', 'plan CPU / RAM', 'input / output token counts', 'number of runs']},
}

t = first('s01', 'TTFT Mean(ms)')
d['llm'] = [{'track': r['赛道'], 'engine': r['引擎'], 'model': r['模型'], 'quant': r['量化'], 'ctx': int(r['上下文窗口']),
             'static_mib': int(r['静态显存(MiB)']), 'conc': int(r['并发']), 'ttft_ms': num(r['TTFT Mean(ms)']),
             'ttft_p99_ms': num(r['TTFT P99(ms)']), 'tok_s': num(r['总吞吐(tok/s)']), 'tok_s_user': num(r['单并发(tok/s)']),
             'peak_mib': int(r['峰值显存(MiB)']), 'power_w': num(r['平均功耗(W)'])} for r in rows(t)] if t else []
d['llm_skipped'] = skipped('s01')

t = first('s02', '并发路数')
d['nvenc'] = [{'res': r['分辨率'], 'codec': r['编码器'], 'preset': r['预设'], 'fmt': r['格式'], 'streams': int(r['并发路数']),
               'fps_each': num(r['单路 FPS']), 'fps_total': num(r['总吞吐 FPS']), 'rt': num(r['实时倍速(x)']),
               'peak_mib': int(r['峰值显存(MiB)']), 'power_w': num(r['平均功耗(W)']), 'state': r['状态']} for r in rows(t)] if t else []

t = first('s03', '综合总分(samples/min)')
d['blender'] = [{'version': r['Blender'], 'backend': r['后端'], 'precision': r['精度'], 'monster': num(r['monster']),
                 'junkshop': num(r['junkshop']), 'classroom': num(r['classroom']), 'total': num(r['综合总分(samples/min)']),
                 'peak_mib': int(r['峰值显存(MiB)']), 'power_w': num(r['平均功耗(W)'])} for r in rows(t)] if t else []

d['diffusers'] = []
d['diffusers_skipped'] = skipped('s04')

t = first('s06', '吞吐(img/min)')
d['comfyui'] = [{'track': r['赛道'], 'model': re.sub(r'\s*\(.*\)$', '', r['模型']), 'quant': r['量化'], 'res': r['分辨率'].replace('x', '×'),
                 'steps': int(r['步数']), 'sampler': r['采样器'], 'sec': num(r['单张耗时(s)']), 'img_min': num(r['吞吐(img/min)']),
                 'peak_mib': int(r['峰值显存(MiB)']), 'power_w': num(r['平均功耗(W)'])} for r in rows(t)] if t else []
d['comfyui_skipped'] = skipped('s06')

# Review flags (why a number should not be quoted yet). Keyed by section; applied to every matching row.
FLAGS = {
    'llm_model': {'deepseek-r1:14b': 'cpu', 'gemma4:12b': 'cpu'},
    'llm_conc_over_1': 'queue',      # Ollama queues requests; OLLAMA_NUM_PARALLEL not recorded
    'power_same': True,              # same average power on every row of a model / section
}
for r in d['llm']:
    f = []
    if r['model'] in FLAGS['llm_model']: f.append(FLAGS['llm_model'][r['model']])
    if r['engine'] == 'ollama' and r['conc'] > 1: f.append('queue')
    r['flags'] = f


def same_power(group):
    return len(group) > 1 and len({x['power_w'] for x in group}) == 1


power_flag = {}
for m in {r['model'] for r in d['llm']}:
    power_flag['llm:' + m] = same_power([r for r in d['llm'] if r['model'] == m])
d['power_suspect'] = {'llm': any(power_flag.values()), 'comfyui': same_power(d['comfyui'])}

out = f'src/data/measured/{gpu}.json'
json.dump(d, open(out, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
print(out, {k: len(v) for k, v in d.items() if isinstance(v, list)}, d['power_suspect'])
