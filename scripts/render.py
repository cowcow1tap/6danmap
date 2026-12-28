#!/usr/bin/env python3
"""Validate one knowledge map and produce an offline page and an editable copy."""
import argparse
import html
import json
import re
from contextlib import ExitStack
from pathlib import Path
from urllib.parse import urlsplit


def need(ok, reason):
    if not ok:
        raise ValueError(reason)


def string(value, path):
    need(isinstance(value, str) and value.strip(), path + " 应为非空文本")


def fields(obj, keys, path):
    need(isinstance(obj, dict), path + " 应为对象")
    for key in keys.split():
        string(obj.get(key), path + "." + key)


def items(obj, key, path="", minimum=1):
    data = obj.get(key)
    need(isinstance(data, list) and len(data) >= minimum,
         f"{path}.{key} 应为数组，至少 {minimum} 项")
    return data


def validate(data):
    fields(data, "title scope overview story", "地图")
    if "badge" in data:
        string(data["badge"], "badge")
    data["schema"] = 4
    need(isinstance(data.get("compact", False), bool), "compact 必须为布尔值")
    nodes = {}
    for i, node in enumerate(items(data, "nodes", minimum=3)):
        path = f"nodes[{i}]"
        fields(node, "id title role goal lecture example practice pitfall solution criterion takeaway", path)
        key = node["id"]
        need(re.fullmatch(r"[a-zA-Z][a-zA-Z0-9_-]*", key) and key not in nodes,
             path + ".id 无效或重复")
        nodes[key] = node
        for field, minimum in (("terms", 2), ("walk", 3)):
            for pair in items(node, field, path, minimum):
                need(isinstance(pair, list) and len(pair) == 2, path + "." + field + " 每项需标题和正文")
                for text in pair:
                    string(text, path + "." + field)
        contrast = items(node, "contrast", path, 2)
        need(len(contrast) == 2, path + ".contrast 需变式和解释")
        for value in contrast:
            string(value, path + ".contrast")
        need(node["solution"] != node["practice"], path + " 作答重复了题面")
        if "parent" in node:
            string(node["parent"], path + ".parent")
        test = items(node, "test", path, 2)
        need(len(test) == 2, path + ".test 需要题目和答案")
        for value in test:
            string(value, path + ".test")
        if not data.get("compact"):
            need("quiz" in node, path + " 系统课需要情境题和解析")
        for q in items(node, "quiz", path) if "quiz" in node else []:
            need(isinstance(q, list) and len(q) == 4 and isinstance(q[1], list)
                 and len(q[1]) >= 2 and type(q[2]) == int and 0 <= q[2] < len(q[1]), path + ".quiz 格式错误")
            for value in [q[0], *q[1], q[3]]:
                string(value, path + ".quiz")
            need(len(set(q[1])) == len(q[1]), path + ".quiz 选项重复")
        for row in items(node, "sheet", path) if "sheet" in node else []:
            need(isinstance(row, list) and len(row) == 3, path + ".sheet 每行需要三项")
            for value in row:
                string(value, path + ".sheet")
        if "icon" in node:
            string(node["icon"], path + ".icon")

    def known(key, path):
        need(isinstance(key, str) and key in nodes, f"{path} 指向不存在的节点 {key}")

    roots = [key for key, node in nodes.items() if "parent" not in node]
    need(len(roots) == 1, "需且仅需一个不含 parent 的中心节点")
    children = {key: [] for key in nodes}
    for key, node in nodes.items():
        if "parent" in node:
            known(node["parent"], key + ".parent")
            children[node["parent"]].append(key)
    order, pending = [], [roots[0]]
    while pending:
        key = pending.pop()
        order.append(nodes[key])
        pending.extend(reversed(children[key]))
    missing = nodes.keys() - {n["id"] for n in order}
    need(not missing, "父子关系有环，无法回到中心 " + ", ".join(sorted(missing)))
    for branch in children[roots[0]]:
        need(children[branch], branch + " 一级分支需要子课")
        if not data.get("compact"):
            for unit in children[branch]:
                need(len(children[unit]) >= 2, unit + " 二级专题需要至少两节三级课")
    for field in ("lecture", "solution", "example", "practice"):
        texts = [n[field].strip() for n in order]
        need(len(set(texts)) == len(texts), field + " 有整段重复，请检查各课独立性")
    data["nodes"] = order
    for i, a in enumerate(items(data, "anchors", minimum=0)):
        path = f"anchors[{i}]"
        fields(a, "term state note", path)
        need(a["state"] in ("提过", "已掌握", "待核实"), path + ".state 无效")
        for key in items(a, "at", path):
            known(key, path)

    edges = set()
    graph = {key: set() for key in nodes}
    for i, link in enumerate(items(data, "links")):
        path = f"links[{i}]"
        fields(link, "from to kind verb why example", path)
        a, b = link["from"], link["to"]
        known(a, path)
        known(b, path)
        need(a != b, path + " 需要两个不同的节点")
        need((a,b) not in edges, path + " 重复的同向关系，请合并解释")
        edges.add((a,b))
        graph[a].add(b)
        graph[b].add(a)
    isolated = [key for key in graph if not graph[key]]
    need(not isolated, "缺少知识关联 " + ", ".join(isolated))
    seen = set()
    pending = roots[:]
    while pending:
        key = pending.pop()
        if key not in seen:
            seen.add(key)
            pending.extend(graph[key]-seen)
    need(len(seen)==len(nodes), "知识关系图中仍有独立子图，请检查桥接依据 " + ", ".join(sorted(nodes.keys()-seen)))
    for i, chain in enumerate(items(data,"chains")):
        path = f"chains[{i}]"
        fields(chain,"title intro limit",path)
        seq = items(chain,"path",path,3)
        if "guide" in chain:
            guide = chain["guide"]
            fields(guide,"question setup",path+".guide")
            for field, length in (("captions",len(seq)),("notes",len(seq)-1)):
                cells = items(guide,field,path+".guide")
                label = path+".guide."+field
                need(len(cells)==length, f"{label} 应有 {length} 项，需与案例路径逐步对应")
                for cell in cells:
                    string(cell,label)
        for k in seq:
            known(k,path)
        for a,b in zip(seq,seq[1:]):
            need((a,b) in edges, f"{path} 缺少真实的有向关系 {a} → {b}")
    for i, step in enumerate(items(data, "steps")):
        path = f"steps[{i}]"
        fields(step, "at do check", path)
        known(step["at"], path)
        if "phase" in step:
            string(step["phase"],path+".phase")
        if "chain" in step:
            need(type(step["chain"])==int and 0<=step["chain"]<len(data["chains"]), path+" 关联案例编号错误")
    for key in ("later", "questions"):
        for text in items(data, key):
            string(text, key)
    data.setdefault("sources", [])
    sources = items(data, "sources", minimum=0)
    for n in nodes.values():
        n.setdefault("refs", [])
        for ref in items(n, "refs", n["id"], minimum=0):
            need(type(ref) == int and 1 <= ref <= len(data["sources"]), n["id"] + " 来源编号错误")
    for e in data["links"]:
        if 'refs' in e:
            for v in items(e,"refs","关联"):
                need(type(v)==int and 1<=v<=len(sources), "关系资料编号错误")
    for i, src in enumerate(sources):
        path = f"sources[{i}]"
        fields(src, "title", path)
        if "url" in src:
            url = src["url"]
            string(url, path + ".url")
            parts = urlsplit(url)
            need(parts.scheme in ("https", "http") and parts.hostname
                 and not re.search(r'[\s<>"\\\x00-\x1f]', url), path + ".url 需要完整的网页地址")


def md_text(text):
    text = " ".join(text.splitlines())
    return re.sub(r"([\\*`_\[\]~|])", r"\\\1", html.escape(text, quote=False))


def markdown(data):
    m = md_text
    title = {n["id"]: m(n["title"]) for n in data["nodes"]}
    depth = {}
    lines = ["# " + m(data["title"]), "", m(data["scope"]), "",
             "[01 全局地图](#atlas)  ·  [02 知识清单](#catalog)  ·  [03 关联机制](#graph)  ·  [04 行动路径](#guide)", "",
             '<a id="atlas"></a>', "## 01 全局地图", "", m(data["overview"]), ""]
    def link(key):
        return f"[{title[key]}](#lesson-{key})"
    for n in data["nodes"]:
        level = depth[n["id"]] = (1 + depth[n["parent"]]) if "parent" in n else 0
        lines.append("    " * level + "- " + link(n["id"]))
    if data["anchors"]:
        lines += ["", "### 你提到的线索", ""]
        for a in data["anchors"]:
            where = "、".join(title[key] for key in a["at"])
            lines.append(f"- **{m(a['term'])}**（{a['state']}） · {where}　{m(a['note'])}")
    lines += ["", '<a id="catalog"></a>',"## 02 知识清单","", "点课程名读完整讲义。",""]
    for i,n in enumerate(data['nodes'],1):
        lines.append(f"{i}. {link(n['id'])}　{m(n['goal'])}")
    lines += ["",'<a id="graph"></a>',"## 03 关联机制","",m(data["story"]),"", "箭头按文字所述的方向阅读。循环和案例是帮助理解的示范，关系成立的条件见每条说明。"]
    for i,chain in enumerate(data["chains"]):
        lines += ["",f'<a id="chain-{i}"></a>',"### "+m(chain['title']),"",m(chain["intro"]),"",
                  " → ".join(link(k) for k in chain["path"]), "",m(chain["limit"])]
    lines += ["", "### 完整关系图", "", "离线网页中可放大、定位节点和点线阅读。以下图形使用 Mermaid 语法，下方保留全部文字解释。","", "```mermaid","flowchart LR"]
    safe=lambda t: ''.join(c if c.isalnum() or c==' ' else '#'+str(ord(c))+';' for c in t)
    code={n["id"]:"N"+str(i) for i,n in enumerate(data["nodes"])}
    for n in data["nodes"]:
        lines.append(f'  {code[n["id"]]}["{safe(n["title"])}"]')
    for edge in data["links"]:
        lines.append(f'  {code[edge["from"]]} -->|"{safe(edge["verb"])}"| {code[edge["to"]]}')
    lines += ["```","","### 逐条理解",""]
    for i,edge in enumerate(data["links"],1):
        lines += [f'{i}. **{m(edge["kind"])}**　{link(edge["from"])} → {m(edge["verb"])} → {link(edge["to"])}',
                  '    - '+m(edge["why"]), '    - 举例　'+m(edge["example"])]
    lines += ["",'<a id="guide"></a>',"## 04 行动路径",""]
    phase = None
    for step in data["steps"]:
        if step.get("phase") and step["phase"]!=phase:
            phase=step["phase"]
            lines += ["","### "+m(phase),""]
        lines += [f'- [ ] {link(step["at"])} · {m(step["do"])}', f'  - 完成标准　{m(step["check"])}']
        if 'chain' in step:
            i=step['chain']
            lines.append(f'  - 关联案例　[{m(data["chains"][i]["title"])}](#chain-{i})')
    for key, caption in (("later", "可以稍后再学"), ("questions", "接下来可以问")):
        lines += ["", "### " + caption, ""] + ["- " + m(x) for x in data[key]]
    lines += ["", "## 课程讲义"]
    for n in data["nodes"]:
        key = n["id"]
        lines += ["", f'<a id="lesson-{key}"></a>', "", "#" * min(6, 3+depth[key]) + " " + title[key], "", m(n["role"]), ""]
        if "parent" in n:
            lines += ["上一级 · " + link(n["parent"]), ""]
        lines += ["**本课目标**　" + m(n["goal"]), "", "**核心讲解**", ""]
        for paragraph in n["lecture"].splitlines():
            if paragraph.strip():
                lines += [m(paragraph), ""]
        for heading, text in n["terms"]:
            lines += ["**" + m(heading) + "**", "", m(text), ""]
        lines += ["**跟着案例走一遍**", "", m(n["example"]), ""]
        for i, (caption, text) in enumerate(n["walk"], 1):
            lines += [f"{i}. **{m(caption)}**　{m(text)}"]
        lines += ["", "**换个条件**　" + m(n["contrast"][0]), "", m(n["contrast"][1]),
                  "", "**常见误区**　" + m(n["pitfall"]), "", "**独立练习**　" + m(n["practice"])]
        if n.get("sheet"):
            lines += ["", "| 项目 | 提示 | 示例 | 我的记录 |", "|---|---|---|---|"]
            for row in n["sheet"]:
                lines.append("| " + " | ".join(map(m, row)) + " |　|")
        for prompt, choices, answer, explanation in n.get("quiz", []):
            lines += ["", "- " + m(prompt) + "　" + " / ".join(map(m,choices)), "  - 参考答案　" + m(choices[answer]) + "。" + m(explanation)]
        lines += ["", "**练习示范**　" + m(n["solution"]), "", "**检查标准**　" + m(n["criterion"])]
        lines += ["", "**迁移自测**　" + m(n["test"][0]), "", "**参考答案**　" + m(n["test"][1])]
        lines += ["", "> 本课要点　" + m(n["takeaway"])]
        if n["refs"]:
            lines += ["", "本课资料　" + "　".join(f"[{v}](#source-{v})" for v in n["refs"])]
    if data["sources"]:
        lines += ["", "## 参考资料", ""]
        for i, src in enumerate(data["sources"], 1):
            label = m(src["title"])
            if "url" in src:
                label = f"[{label}](<{src['url']}>)"
            lines.append(f'{i}. <a id="source-{i}"></a>{label}')
    return "\n".join(lines) + "\n"


def build(data, base):
    validate(data)
    from network import arrange
    data["layout"] = arrange(data["nodes"],data["links"])
    data["portraitLayout"] = arrange(data["nodes"],data["links"],.72)
    template = Path(__file__).resolve().parents[1] / "assets" / "map.html"
    text = json.dumps(data, ensure_ascii=False, allow_nan=False, separators=(",", ":"))
    safe = text.replace("<", r"\u003c").replace(">", r"\u003e").replace("&", r"\u0026")
    page = template.read_text(encoding="utf-8")
    for key, filename in [("__MAP_STYLE__", "mind.css"), ("__MAP_SCRIPT__", "mind.js")]:
        asset = template.with_name(filename).read_text(encoding="utf-8")
        if filename=="mind.css":
            asset = template.with_name("fonts.css").read_text(encoding="utf-8") + "\n" + asset
            asset += "\n" + template.with_name("modules.css").read_text(encoding="utf-8")
        else:
            asset = asset.replace("/* course modules */",template.with_name("modules.js").read_text(encoding="utf-8"))
        page = page.replace(key, asset, 1)
    page = page.replace("__MAP_JSON__", safe, 1)
    content = [page, markdown(data)]
    targets = [Path(str(base) + ext) for ext in (".html", ".md")]
    base.parent.mkdir(parents=True, exist_ok=True)
    created = []
    try:
        with ExitStack() as stack:
            for target, body in zip(targets, content):
                handle = stack.enter_context(target.open("x", encoding="utf-8"))
                created.append(target)
                handle.write(body)
    except BaseException:
        for path in created:
            path.unlink(missing_ok=True)
        raise
    for path in targets:
        print(path.absolute())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("--out", required=True, type=Path, help="输出路径，不含扩展名")
    args = parser.parse_args()
    try:
        build(json.loads(args.input.read_text(encoding="utf-8-sig")), args.out)
    except (OSError, ValueError) as error:
        parser.error(str(error))
