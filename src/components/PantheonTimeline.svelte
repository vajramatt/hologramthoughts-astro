<script lang="ts">
  /* The Long Arrival — an interactive lifeline timeline of the Hindu pantheon.
     Each deity fades in at first attestation and fades out as its cult recedes;
     click a lifeline to read its note. Committed-dark TokyoNight scope (`--pt-*`)
     so the piece reads the same in either site theme. Fonts resolve to the
     site's loaded JetBrains Mono (--font-mono) / Inter Tight (--font-ui). */

  import { GROUPS, type Cat } from '../data/pantheon';

  const T0 = -1500, T1 = 1200, SPAN = T1 - T0, X0 = 14;
  const pct = (y: number) => ((y - T0) / SPAN) * 100;
  const xp = (y: number) => X0 + ((100 - X0) * pct(y)) / 100;

  const COLORS: Record<Cat, string> = {
    vedic: '#ff9e64', vaishnava: '#e0af68', shaiva: '#7aa2f7', shakta: '#f7768e', liminal: '#73daca', asura: '#bb9af7',
  };

  // opacity floor: prominence reads as intensity, nothing becomes invisible
  function rgba(hex: string, a: number): string {
    const a2 = 0.35 + a * 0.65;
    const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${a2})`;
  }

  const STRATA = [
    { y0: -1500, label: 'RIGVEDA' },
    { y0: -900, label: 'BRAHMANAS · UPANISHADS' },
    { y0: -400, label: 'EPICS' },
    { y0: 300, label: 'PURANAS' },
  ];

  const TICKS = [-1500, -1000, -500, 0, 500, 1000];
  const tickLabel = (y: number) => (y < 0 ? `${Math.abs(y)} BCE` : y === 0 ? '0' : `${y} CE`);

  const LEGEND: [Cat | 'grad', string][] = [
    ['vedic', 'vedic old guard'], ['vaishnava', 'vaishnava orbit'], ['shaiva', 'shaiva orbit'],
    ['shakta', 'shakta / goddess'], ['liminal', 'liminal / crosses camps'], ['asura', 'asuras / adversaries'],
    ['grad', 'opacity = prominence'],
  ];

  let active = $state<{ g: number; d: number } | null>(null);
  const open = $derived(active ? GROUPS[active.g].deities[active.d] : null);

  function select(g: number, d: number) { active = { g, d }; }
  function onKey(e: KeyboardEvent, g: number, d: number) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(g, d); }
  }
</script>

<div class="pt-root">
  <div class="pt-inner">
    <div class="pt-eyebrow">// <b>1500 BCE — 1200 CE</b> · four textual strata · rigveda → brahmanas → epics → puranas</div>

    <div class="pt-legend">
      {#each LEGEND as [c, label]}
        {#if c === 'grad'}
          <span><i class="pt-grad"></i> {label}</span>
        {:else}
          <span><i class="pt-dot" style="background:{COLORS[c]}"></i> {label}</span>
        {/if}
      {/each}
    </div>

    <div class="pt-chart-scroll">
      <div class="pt-chart">
        <div class="pt-strata" aria-hidden="true">
          {#each STRATA as s}
            <div class="pt-stratum" style="left:{xp(s.y0)}%"><div class="pt-slabel">{s.label}</div></div>
          {/each}
        </div>

        {#each GROUPS as g, gi}
          <div class="pt-group">
            <div class="pt-grouph">{g.name}<small>{g.sub}</small></div>
            {#each g.deities as d, di}
              <div
                class="pt-track {active?.g === gi && active?.d === di ? 'active' : ''}"
                role="button"
                tabindex="0"
                aria-label={`${d.n}, details`}
                onclick={() => select(gi, di)}
                onkeydown={(e) => onKey(e, gi, di)}
              >
                <div class="pt-tlabel">{d.n}<small>{d.s}</small></div>
                {#each d.spans as sp}
                  {#if d.kind === 'concept'}
                    <div class="pt-band concept" style="left:{xp(sp[0])}%; width:{xp(sp[1]) - xp(sp[0])}%; border-color:{COLORS[d.c]}"></div>
                  {:else}
                    <div class="pt-band" style="left:{xp(sp[0])}%; width:{xp(sp[1]) - xp(sp[0])}%; background:linear-gradient(90deg,{rgba(COLORS[d.c], sp[2])},{rgba(COLORS[d.c], sp[3])})"></div>
                  {/if}
                {/each}
                <div class="pt-marker" style="left:{xp(d.spans[0][0])}%; background:{COLORS[d.c]}"></div>
              </div>
            {/each}
          </div>
        {/each}
      </div>

      <div class="pt-axis">
        {#each TICKS as y}
          <div class="pt-tick" style="left:{xp(y)}%">{tickLabel(y)}</div>
        {/each}
      </div>
    </div>

    <div class="pt-detail {open ? 'open' : ''}" role="region" aria-live="polite">
      {#if open}
        <button class="pt-close" onclick={() => (active = null)}>close ✕</button>
        <h3>{open.n}<span>{open.s}</span></h3>
        <div class="pt-first">FIRST ATTESTED · {open.first}</div>
        <p>{open.note}</p>
      {/if}
    </div>

    <!-- print-only: full deity notes, since tapping can't exist on paper -->
    <section class="pt-appendix">
      <h4>appendix — deity notes</h4>
      <div class="pt-ah">// full detail for every lifeline above</div>
      {#each GROUPS as g}
        {#each g.deities as d}
          <div class="pt-aentry">
            <h5>{d.n}<span>{d.s}</span></h5>
            <div class="pt-afirst">FIRST ATTESTED · {d.first}</div>
            <p>{d.note}</p>
          </div>
        {/each}
      {/each}
    </section>
  </div>
</div>

<style>
  .pt-root {
    --pt-bg: #1a1b26; --pt-panel: #24283b; --pt-line: #414868;
    --pt-fg: #c0caf5; --pt-muted: #787fa8; --pt-faint: #565f89;
    --pt-blue: #7aa2f7; --pt-cyan: #7dcfff; --pt-magenta: #bb9af7;
    --pt-orange: #ff9e64; --pt-yellow: #e0af68; --pt-red: #f7768e;
    --pt-teal: #73daca; --pt-green: #9ece6a;
    color-scheme: dark;
    /* break out of the max-w-3xl prose column to a full-bleed dark band */
    width: 100vw;
    margin: 3.5rem 0;
    margin-left: calc(50% - 50vw);
    background: var(--pt-bg);
    color: var(--pt-fg);
    font-family: var(--font-ui);
    line-height: 1.7;
    border-top: 1px solid var(--pt-line);
    border-bottom: 1px solid var(--pt-line);
  }
  .pt-inner { max-width: 1080px; margin: 0 auto; padding: 36px 20px 8px; }
  .pt-root :global(*) { box-sizing: border-box; }

  .pt-eyebrow { font-family: var(--font-mono); font-size: 12px; letter-spacing: 0.06em; color: var(--pt-faint); margin-bottom: 20px; }
  .pt-eyebrow b { color: var(--pt-orange); font-weight: 400; }

  .pt-legend { display: flex; flex-wrap: wrap; gap: 12px 24px; padding: 4px 0 20px; font-family: var(--font-mono); font-size: 11px; color: var(--pt-muted); }
  .pt-legend span { display: flex; align-items: center; gap: 8px; }
  .pt-dot { width: 10px; height: 10px; border-radius: 3px; }
  .pt-grad { width: 46px; height: 8px; border-radius: 4px; background: linear-gradient(90deg, rgba(122, 162, 247, 0.3), #7aa2f7); }

  .pt-chart-scroll { overflow-x: auto; padding-bottom: 8px; -webkit-overflow-scrolling: touch; }
  .pt-chart { min-width: 860px; position: relative; padding: 30px 0 0; }
  .pt-strata { position: absolute; inset: 0; pointer-events: none; }
  .pt-stratum { position: absolute; top: 0; bottom: 0; border-left: 1px dashed #33375a; }
  .pt-slabel { position: absolute; top: 0; left: 0; font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.1em; color: var(--pt-faint); background: var(--pt-bg); padding: 2px 8px; white-space: nowrap; }
  .pt-group { position: relative; }
  .pt-grouph { font-family: var(--font-mono); font-weight: 600; font-size: 14px; color: var(--pt-fg); margin: 30px 0 6px; position: relative; z-index: 2; }
  .pt-grouph::before { content: "❯ "; color: var(--pt-green); }
  .pt-grouph small { font-weight: 400; font-size: 10px; letter-spacing: 0.08em; color: var(--pt-faint); margin-left: 10px; }
  .pt-track { position: relative; height: 34px; margin: 3px 0; cursor: pointer; border-radius: 6px; transition: background 0.15s; }
  .pt-track:hover, .pt-track:focus-visible { background: rgba(192, 202, 245, 0.06); outline: none; }
  .pt-track.active { background: rgba(192, 202, 245, 0.12); }
  .pt-tlabel { position: absolute; left: 0; top: 50%; transform: translateY(-50%); font-family: var(--font-mono); font-size: 12.5px; color: var(--pt-fg); width: 118px; z-index: 2; white-space: nowrap; line-height: 1.25; }
  .pt-tlabel small { display: block; font-size: 10px; color: var(--pt-faint); font-weight: 400; }
  .pt-band { position: absolute; top: 50%; transform: translateY(-50%); height: 13px; border-radius: 4px; z-index: 1; box-shadow: 0 0 0 1px rgba(192, 202, 245, 0.1); }
  .pt-marker { position: absolute; top: 50%; transform: translate(-50%, -50%); width: 5px; height: 21px; border-radius: 2px; z-index: 2; }
  /* the "asura" row is a word, not a being — draw it as a dashed outline, not a solid cult-band */
  .pt-band.concept { background: transparent; border: 1.5px dashed; box-shadow: none; opacity: 0.9; }

  .pt-axis { position: relative; height: 36px; border-top: 1px solid var(--pt-line); min-width: 860px; margin-top: 10px; }
  .pt-tick { position: absolute; top: 8px; transform: translateX(-50%); font-family: var(--font-mono); font-size: 10px; color: var(--pt-faint); }

  .pt-detail { position: sticky; bottom: 0; z-index: 10; background: var(--pt-panel); border-top: 2px solid var(--pt-magenta); padding: 20px; margin: 0 -20px; display: none; box-shadow: 0 -10px 26px rgba(0, 0, 0, 0.5); }
  .pt-detail.open { display: block; }
  .pt-detail h3 { font-family: var(--font-mono); font-weight: 600; font-size: 19px; color: var(--pt-fg); margin: 0; }
  .pt-detail h3::before { content: "❯ "; color: var(--pt-green); }
  .pt-detail h3 span { font-size: 11px; color: var(--pt-faint); font-weight: 400; margin-left: 10px; }
  .pt-detail p { font-size: 15px; color: #a9b1d6; margin: 8px 0 0; max-width: 760px; }
  .pt-first { font-family: var(--font-mono); font-size: 11px; margin-top: 10px; color: var(--pt-yellow); }
  .pt-close { position: absolute; top: 12px; right: 16px; background: none; border: 1px solid var(--pt-line); color: var(--pt-muted); font-family: var(--font-mono); font-size: 11px; padding: 4px 10px; border-radius: 4px; cursor: pointer; }
  .pt-close:hover { color: var(--pt-fg); border-color: var(--pt-muted); }

  .pt-appendix { display: none; }

  @media (max-width: 640px) {
    .pt-tlabel { width: 98px; font-size: 11.5px; }
  }
  @media print {
    .pt-root { width: auto; margin: 0; border: none; }
    .pt-chart-scroll { overflow: visible; }
    .pt-chart, .pt-axis { min-width: 0; width: 100%; }
    .pt-detail { display: none !important; }
    .pt-track { cursor: auto; }
    .pt-appendix { display: block; padding: 26px 0 10px; border-top: 1px solid var(--pt-line); margin-top: 20px; }
    .pt-appendix h4 { font-family: var(--font-mono); font-weight: 700; font-size: 16px; margin: 0 0 6px; }
    .pt-ah { font-family: var(--font-mono); font-size: 10px; color: var(--pt-faint); margin-bottom: 16px; }
    .pt-aentry { break-inside: avoid; margin: 14px 0; padding-left: 16px; border-left: 2px solid var(--pt-line); }
    .pt-aentry h5 { font-family: var(--font-mono); font-weight: 600; font-size: 13px; color: var(--pt-fg); margin: 0; }
    .pt-aentry h5 span { color: var(--pt-faint); font-weight: 400; margin-left: 8px; font-size: 10px; }
    .pt-afirst { font-family: var(--font-mono); font-size: 10px; color: var(--pt-yellow); margin: 2px 0 4px; }
    .pt-aentry p { font-size: 11.5px; color: #a9b1d6; line-height: 1.55; margin: 0; }
  }
</style>
