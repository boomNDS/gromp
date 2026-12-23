import mascotUrl from "../public/icon/48.png?inline";

// Anchor to a unique ID or class before falling back to sibling position.
export function selectorFor(element: Element) {
  let path = "";
  for (
    let node: Element | null = element;
    node && node !== document.body;
    node = node.parentElement
  ) {
    const tag = CSS.escape(node.localName);
    const suffix = path ? ` > ${path}` : "";
    const candidates = [
      ...(node.id ? [`#${CSS.escape(node.id)}`] : []),
      ...Array.from(node.classList, (c) => `${tag}.${CSS.escape(c)}`),
    ];
    for (const candidate of candidates) {
      const selector = candidate + suffix;
      if (document.querySelectorAll(selector).length === 1) return selector;
    }
    const siblings = Array.from(node.parentElement?.children ?? []).filter(
      (el) => el.localName === node?.localName,
    );
    const firstClass = node.classList.item(0);
    const match = firstClass ? `${tag}.${CSS.escape(firstClass)}` : tag;
    path = `${match}:nth-of-type(${siblings.indexOf(node) + 1})${suffix}`;
  }
  return `body > ${path}`;
}

function makeMovable(
  bar: HTMLElement,
  grip: HTMLButtonElement,
  signal: AbortSignal,
) {
  let drag: { id: number; dx: number; dy: number } | undefined;
  let moved = false;

  function place(x: number, y: number) {
    const { width, height } = bar.getBoundingClientRect();
    bar.style.transform = "none";
    bar.style.bottom = "auto";
    bar.style.left = `${Math.max(8, Math.min(x, innerWidth - width - 8))}px`;
    bar.style.top = `${Math.max(8, Math.min(y, innerHeight - height - 8))}px`;
  }

  bar.onpointerdown = (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    const button = (event.target as Element).closest("button");
    if (button && button !== grip) return;
    const { left, top } = bar.getBoundingClientRect();
    drag = {
      id: event.pointerId,
      dx: event.clientX - left,
      dy: event.clientY - top,
    };
    moved = false;
    const handle = button ?? bar;
    handle.setPointerCapture(event.pointerId);
    bar.classList.add("dragging");
  };
  bar.onpointermove = (event) => {
    if (event.pointerId !== drag?.id) return;
    moved = true;
    place(event.clientX - drag.dx, event.clientY - drag.dy);
  };
  bar.onlostpointercapture = (event) => {
    if (event.pointerId !== drag?.id) return;
    drag = undefined;
    bar.classList.remove("dragging");
  };
  grip.onclick = (event) => {
    if (moved && event.detail !== 0) return;
    const { top, height } = bar.getBoundingClientRect();
    place(
      bar.getBoundingClientRect().left,
      top + height / 2 > innerHeight / 2 ? 18 : innerHeight - height - 18,
    );
  };
  function fit() {
    if (bar.style.top) place(bar.offsetLeft, bar.offsetTop);
  }
  const observer = new ResizeObserver(fit);
  observer.observe(bar);
  window.addEventListener("resize", fit, { signal });
  signal.addEventListener("abort", () => observer.disconnect());
}

export function pick(save: (selectors: string[]) => Promise<void>) {
  const host = document.createElement("div");
  host.style.cssText =
    "all:initial!important;position:fixed!important;inset:0!important;z-index:2147483647!important;pointer-events:none!important";
  const shadow = host.attachShadow({ mode: "closed" });
  const style = document.createElement("style");
  style.textContent = `
 .box{position:absolute;box-sizing:border-box;background:#24231f66;box-shadow:inset 0 0 0 3px #ffda64;outline:2px solid #24231f;outline-offset:-2px}
 .box.hover{background:#ffda6433;outline-style:dashed;outline-offset:-3px}
 .bar{position:absolute;bottom:18px;left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100vw - 40px);pointer-events:auto;background:#faf7ed;color:#24231f;border:2px solid;padding:10px;box-shadow:3px 3px #24231f;font:600 14px/1.4 monospace}
 .bar{cursor:grab;touch-action:none;user-select:none;max-height:calc(100vh - 52px);overflow:auto}
 .row{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap}
 .grip{display:flex;align-items:center;gap:8px;font-size:17px;letter-spacing:-1px;cursor:grab;border:none;box-shadow:none;background:none;padding:7px 3px}
 .grip img{image-rendering:pixelated;pointer-events:none}
 .grip::before{content:"";width:12px;height:18px;background:radial-gradient(circle,#24231f 1.5px,transparent 1.6px) 0 0/6px 6px}
 .bar.dragging,.dragging .grip{cursor:grabbing}
 span{padding:0 10px;border-left:1px dashed #625f56}
 small{display:block;margin-top:9px;text-align:center;color:#514f47;font-size:12px}
 button{background:#faf7ed;color:inherit;border:1px solid;box-shadow:2px 2px;padding:8px 10px;font:inherit;cursor:pointer}
 button:last-child{background:#ffda64}
 button:hover:enabled{background:#ffe991}
 button:active:enabled{transform:translate(2px,2px);box-shadow:none}
 button:disabled{opacity:.5;cursor:default}
 `;
  const bar = document.createElement("div");
  bar.className = "bar";
  const row = document.createElement("div");
  row.className = "row";
  const title = document.createElement("button");
  title.className = "grip";
  title.type = "button";
  title.title = "Drag to move or click to switch sides";
  title.setAttribute("aria-label", "Move toolbar");
  const mascot = document.createElement("img");
  mascot.src = mascotUrl;
  mascot.width = mascot.height = 24;
  mascot.alt = "";
  mascot.draggable = false;
  title.append(mascot, "gromp");
  const count = document.createElement("span");
  count.setAttribute("role", "status");
  const hint = document.createElement("small");
  hint.textContent =
    "Click to select · ↑ ↓ Resize · Enter to hide · Esc to cancel";
  row.append(title, count);
  bar.append(row, hint);
  const marks = document.createElement("div");
  const hover = document.createElement("div");
  hover.className = "box hover";
  shadow.append(style, marks, hover, bar);
  document.documentElement.append(host);

  const controller = new AbortController();
  makeMovable(bar, title, controller.signal);
  const options = { capture: true, signal: controller.signal };
  const selected = new Set<Element>();
  const history: Element[][] = [];
  let leaf: Element | null = null;
  let target: Element | null = null;

  function button(text: string, action: () => void) {
    const button = document.createElement("button");
    button.textContent = text;
    button.onclick = (event) => {
      if (event.isTrusted) action();
    };
    row.append(button);
    return button;
  }
  let group: string | undefined;
  let candidate = "";
  let matches: Element[] = [];
  const similar = button("Select similar", () => {
    if (!candidate) return;
    history.push([...selected]);
    group = candidate;
    for (const item of matches) selected.add(item);
    refresh();
  });
  const undo = button("Undo", undoLast);
  button("Cancel", stop);
  const hide = button("Hide", confirm);
  function stop() {
    controller.abort();
    host.remove();
  }
  function position(box: HTMLElement, node: Element) {
    const { top, left, width, height } = node.getBoundingClientRect();
    box.style.cssText = `top:${top}px;left:${left}px;width:${width}px;height:${height}px`;
  }
  function refresh() {
    similar.hidden = true;
    const first = selected.values().next().value;
    if (selected.size === 1 && first?.classList.length) {
      candidate =
        CSS.escape(first.localName) +
        Array.from(first.classList, (c) => `.${CSS.escape(c)}`).join("");
      matches = Array.from(document.body.querySelectorAll(candidate));
      similar.hidden = matches.length < 2;
      similar.textContent = `Select similar (${matches.length})`;
    }
    marks.replaceChildren();
    for (const node of selected) {
      const box = document.createElement("div");
      box.className = "box";
      position(box, node);
      marks.append(box);
    }
    count.textContent = `${selected.size} selected`;
    undo.disabled = !history.length;
    hide.disabled = !selected.size;
    hide.textContent = selected.size ? `Hide ${selected.size}` : "Hide";
  }
  refresh();
  function highlight(node: Element | null) {
    target = node;
    hover.hidden = !node;
    if (node) position(hover, node);
  }
  function point(event: MouseEvent) {
    const node = event.target;
    leaf =
      node instanceof Element &&
      node !== document.body &&
      document.body?.contains(node)
        ? node
        : null;
    highlight(
      (leaf && [...selected].find((item) => item.contains(leaf))) || leaf,
    );
  }
  function toggle(node: Element) {
    group = undefined;
    history.push([...selected]);
    if (!selected.delete(node)) {
      // Keep only the latest choice when regions are nested.
      for (const item of selected)
        if (node.contains(item) || item.contains(node)) selected.delete(item);
      selected.add(node);
    }
    refresh();
  }
  function undoLast() {
    undo.blur();
    group = undefined;
    const previous = history.pop();
    if (!previous) return;
    selected.clear();
    for (const item of previous) selected.add(item);
    refresh();
  }
  function confirm() {
    if (!selected.size || controller.signal.aborted) return;
    const nodes = [...selected].filter((node) => document.body?.contains(node));
    if (nodes.length !== selected.size) {
      selected.clear();
      for (const node of nodes) selected.add(node);
      group = undefined;
      history.length = 0;
      hint.textContent = "The page changed. Review the remaining selection.";
      refresh();
      return;
    }
    const selectors = group ? [group] : [...new Set(nodes.map(selectorFor))];
    stop();
    void save(selectors).catch(() =>
      window.alert("Gromp could not save these rules."),
    );
  }
  function reposition() {
    let index = 0;
    for (const node of selected)
      position(marks.children[index++] as HTMLElement, node);
    if (target) position(hover, target);
  }
  window.addEventListener("scroll", reposition, options);
  window.addEventListener("resize", reposition, options);
  window.addEventListener("pagehide", stop, options);
  window.addEventListener("mousemove", point, options);
  window.addEventListener(
    "keydown",
    (event) => {
      if (!event.isTrusted) return;
      if (event.key === "Escape") stop();
      else if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "z"
      )
        undoLast();
      else if (event.key === "Enter" && event.target !== host) confirm();
      else if (
        event.key === "ArrowUp" &&
        target?.parentElement &&
        target.parentElement !== document.body
      )
        highlight(target.parentElement);
      else if (event.key === "ArrowDown" && leaf && target) {
        let child = leaf;
        while (child.parentElement && child.parentElement !== target)
          child = child.parentElement;
        if (child.parentElement === target) highlight(child);
      } else return;
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    options,
  );
  for (const type of [
    "pointerdown",
    "mousedown",
    "pointerup",
    "mouseup",
    "click",
    "auxclick",
    "dblclick",
  ] as const) {
    window.addEventListener(
      type,
      (event) => {
        if (event.target === host) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        if (type !== "click" || !event.isTrusted) return;
        if (event.target !== leaf) point(event);
        if (target?.isConnected) toggle(target);
      },
      options,
    );
  }
  return stop;
}
