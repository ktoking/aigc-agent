// The first delivery also teaches the two ways to gather food. Later requests
// rotate when the player sleeps, so the farm can be visited at any pace.
const requests = [
  {
    sender: "阿禾的来信",
    note: "灶上的汤底刚开。捎一尾鲫鱼，再摘一把青菜，我给你留了两包樱桃萝卜种子。",
    goods: { greens: 6, fish: 1 },
  },
  {
    sender: "早市的小摊",
    note: "早市的竹篮还空着一角，想装几颗刚拔的樱桃萝卜，配一把青菜。",
    goods: { radishes: 3, greens: 3 },
  },
  {
    sender: "桥边面馆",
    note: "客人爱吃今天的鲜鱼面。等你路过，带两尾池鱼和一把青菜来。",
    goods: { fish: 2, greens: 3 },
  },
];
const labels = { greens: "青菜", fish: "鲫鱼", radishes: "樱桃萝卜" };
const $ = (id) => document.getElementById(id);
const amount = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : 0);

export function createJournal(
  save,
  { changed, onShip, onMorning, radishesGrowing },
) {
  const old = save?.journal || {};
  const state = {
    day: Math.max(1, amount(old.day)),
    request:
      Number.isInteger(old.request) &&
      old.request >= 0 &&
      old.request < requests.length
        ? old.request
        : 0,
    delivered: old.delivered === true,
    greens: amount(old.greens ?? save?.harvest),
    fish: amount(old.fish),
    radishes: amount(old.radishes),
    seeds: amount(old.seeds),
    learned: old.learned === true,
  };
  let selected = "greens";
  const panel = $("dayPanel");
  function render() {
    const order = requests[state.request];
    $("dayLabel").textContent = "春日 · 第 " + state.day + " 天";
    $("dayHeading").textContent = "第 " + state.day + " 天的委托";
    $("letterSender").textContent = order.sender;
    $("letterNote").textContent = order.note;
    $("count").textContent = state.greens + state.radishes;
    $("fishCount").textContent = state.fish;
    $("orderGoods").replaceChildren(
      ...Object.entries(order.goods).map(([key, need]) => {
        const li = document.createElement("li"),
          name = document.createElement("span"),
          count = document.createElement("strong");
        name.textContent = labels[key];
        count.textContent = state.delivered
          ? "已交付"
          : state[key] + " / " + need;
        li.classList.toggle("enough", state.delivered || state[key] >= need);
        li.append(name, count);
        return li;
      }),
    );
    const ready = Object.entries(order.goods).every(
      ([key, need]) => state[key] >= need,
    );
    $("shipOrder").disabled = !ready || state.delivered;
    $("shipOrder").textContent = state.delivered ? "今日已交货" : "放入交货箱";
    $("letter").classList.toggle("ready", ready && !state.delivered);
    $("seedChoice").hidden =
      !state.learned ||
      document.querySelector('.tool[aria-pressed="true"]')?.dataset.tool !==
        "seed";
    $("radishSeed").disabled = !state.seeds;
    $("radishSeed").textContent = "樱桃萝卜 · " + state.seeds + " 包";
    $("basicSeed").setAttribute("aria-pressed", String(selected === "greens"));
    $("radishSeed").setAttribute("aria-pressed", String(selected === "radish"));
    $("nextDay").textContent = "回屋休息，进入第 " + (state.day + 1) + " 天";
  }
  function open() {
    $("guidePanel").hidden = true;
    panel.hidden = false;
    $("letter").setAttribute("aria-expanded", "true");
    render();
  }
  function close() {
    panel.hidden = true;
    $("letter").setAttribute("aria-expanded", "false");
  }
  $("letter").onclick = () => (panel.hidden ? open() : close());
  $("dayClose").onclick = close;
  $("basicSeed").onclick = () => {
    selected = "greens";
    render();
  };
  $("radishSeed").onclick = () => {
    if (state.seeds) {
      selected = "radish";
      render();
    }
  };
  $("shipOrder").onclick = () => {
    const goods = Object.entries(requests[state.request].goods);
    if (state.delivered || !goods.every(([key, need]) => state[key] >= need))
      return;
    for (const [key, need] of goods) state[key] -= need;
    state.delivered = true;
    state.learned = true;
    state.seeds += 2;
    selected = "radish";
    render();
    changed();
    onShip();
    close();
  };
  $("nextDay").onclick = () => {
    state.day++;
    state.delivered = false;
    const candidate = (state.day - 1) % requests.length;
    const canGrowRadishes =
      state.radishes >= 3 || state.seeds > 0 || radishesGrowing();
    state.request = candidate === 1 && !canGrowRadishes ? 0 : candidate;
    close();
    onMorning(state.day);
    render();
    changed();
  };
  function useSpecialSeed() {
    if (selected !== "radish" || !state.seeds) return "greens";
    state.seeds--;
    if (!state.seeds) selected = "greens";
    render();
    return "radish";
  }
  render();
  return {
    state,
    render,
    open,
    close,
    useSpecialSeed,
    get seed() {
      return selected;
    },
  };
}
