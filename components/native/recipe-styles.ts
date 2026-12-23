// The site's own sheet: the design's palette, type and controls, plus every
// class the tool and chrome use. It loads after the kit's frame.css, so it
// wins on every look it paints.
export const recipeStyles: string = `
:root{
  --background:#F1F3F6;--surface:#FFFFFF;--surface-alt:#E7EAF0;
  --text:#14181F;--text-soft:#4A5260;--text-faint:#6B7280;
  --accent:#A61E5E;--accent-deep:#8F1A50;--accent-pressed:#761341;--on-accent:#FFFFFF;--accent-soft:#F7D9E6;
  --secondary:#1B5E43;--secondary-soft:#DFEBE6;
  --warn:#9A6200;--warn-soft:#F3E7D3;--flag:#B3261E;--flag-soft:#F8E3E1;
  --line:#D4D9E2;--control-line:#828BA0;
  --radius:14px;--radius-small:10px;
  --motion-fast:140ms;--motion-slow:320ms;
}
body{background:var(--background);color:var(--text);font-family:'Hanken Grotesk',system-ui,-apple-system,sans-serif;font-size:17px;line-height:1.6;}
h1,h2,h3,h4{font-family:'Bricolage Grotesque',system-ui,sans-serif;font-weight:700;line-height:1.15;letter-spacing:-0.01em;}
h1,h2,h3{text-wrap:balance;}
p{text-wrap:pretty;}
a{color:var(--accent);text-underline-offset:3px;}
a:hover{color:var(--accent-deep);}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px;}

/* Buttons: one primary fill, one secondary outline. State changes are colour,
   never paleness; the not-ready primary keeps its hue at lowered contrast. */
button.ss-primary,a.ss-primary{background:var(--accent);color:var(--on-accent);border:0;border-radius:var(--radius-small);font-weight:600;font-size:17px;min-block-size:44px;padding:10px 22px;cursor:pointer;text-decoration:none;}
button.ss-primary:hover{background:var(--accent-deep);}
button.ss-primary:active{background:var(--accent-pressed);}
button.ss-primary[aria-disabled='true'],button.ss-primary[aria-disabled='true']:hover{background:var(--accent);opacity:.5;cursor:not-allowed;}
button.ss-secondary,a.ss-secondary{background:var(--surface);color:var(--text);border:1.5px solid var(--control-line);border-radius:var(--radius-small);font-weight:600;font-size:16px;min-block-size:44px;padding:9px 18px;cursor:pointer;text-decoration:none;}
button.ss-secondary:hover{background:var(--surface-alt);}
button.ss-secondary:active{background:var(--surface-alt);border-color:var(--text-soft);}
button.ss-secondary:disabled{opacity:.45;cursor:not-allowed;}
.ss-hint{color:var(--text-soft);font-size:15px;margin:6px 0 0;}

/* Form controls: one family, every edge visible against its ground. */
.ss-tool textarea,.ss-tool input,.ss-tool select{background:var(--surface);color:var(--text);border:1.5px solid var(--control-line);border-radius:var(--radius-small);font:inherit;font-size:16.5px;padding:12px 14px;}
.ss-tool textarea:hover,.ss-tool input:hover{border-color:var(--text-soft);}
.ss-tool select{appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%234A5260' stroke-width='2' stroke-linecap='round'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 14px center;padding-inline-end:36px;}

/* The tool: labels, the paste well, the count, the states. */
.ss-tool{background:var(--surface);border-radius:var(--radius);}
.ss-paste{display:block;font-size:15px;font-weight:600;color:var(--text-soft);margin:0 0 6px;}
.ss-textarea{inline-size:100%;min-block-size:150px;resize:vertical;line-height:1.55;}
.ss-count{margin:6px 0 0;font-size:14px;color:var(--text-faint);}
.ss-alert{margin:14px 0 0;padding:12px 16px;background:var(--flag-soft);border-radius:var(--radius-small);color:var(--flag);font-size:15.5px;}
.ss-alert a{color:var(--flag);font-weight:600;}
/* The too-short stop completes as a quiet note panel, not the error tone. */
.ss-result-short{margin:14px 0 0;padding:12px 16px;background:var(--surface-alt);border-radius:var(--radius-small);font-size:15.5px;color:var(--text-soft);}
.ss-progress{margin:16px 0 0;}
.ss-progress-line{margin:0 0 8px;font-size:15px;color:var(--text-soft);}
.ss-progressbar{block-size:10px;border-radius:999px;background:var(--surface-alt);overflow:hidden;}
.ss-progressbar i{display:block;block-size:100%;background:var(--accent);border-radius:999px;transition:inline-size var(--motion-fast) linear;}
.ss-result{margin:18px 0 0;animation:ss-arrive var(--motion-slow) ease-out both;}
@keyframes ss-arrive{from{opacity:0;transform:translateY(8px);}to{opacity:1;transform:none;}}
.ss-score-row{display:flex;flex-wrap:wrap;align-items:baseline;gap:14px;margin:0 0 10px;}
.ss-score-num{font-size:46px;font-weight:700;line-height:1;font-family:'Bricolage Grotesque',system-ui,sans-serif;}
.ss-score-word{font-size:20px;font-weight:700;}
.ss-score-band{position:relative;block-size:14px;border-radius:999px;overflow:hidden;display:flex;margin:0 0 14px;}
.ss-score-band b{flex:34 0 0;background:var(--secondary-soft);}
.ss-score-band b:nth-child(2){flex:33 0 0;background:var(--warn-soft);}
.ss-score-band b:nth-child(3){flex:33 0 0;background:var(--flag-soft);}
.ss-score-cursor{position:absolute;inset-block-start:1px;block-size:12px;inline-size:4px;border-radius:2px;background:var(--text);}
.ss-verdict{margin:0 0 16px;font-size:16.5px;}
.ss-flags{margin:0;}
.ss-flags-heading{font-size:15px;font-weight:700;color:var(--text-soft);margin:0 0 10px;}
.ss-flag{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;margin:0 0 10px;}
.ss-chip{background:var(--surface-alt);border-radius:999px;font-size:13.5px;font-weight:700;padding:3px 10px;white-space:nowrap;}
.score-chip-low{color:var(--secondary);}
.score-chip-mid{color:var(--warn);}
.score-chip-high{color:var(--flag);}
.ss-flag-reason{font-size:15.5px;color:var(--text-soft);}
.ss-copy-row{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;margin:16px 0 0;}
.ss-copy{font-size:15px;}
.ss-signals{margin:16px 0 0;font-size:15.5px;color:var(--text-soft);}
.ss-fineprint{margin:14px 0 0;font-size:14px;color:var(--text-faint);}
.ss-fineprint a{color:var(--accent);}
/* Links inside running text keep an underline: colour alone is not 3:1 against
   the surrounding ink (WCAG 1.4.1 link-in-text-block). */
p a{text-decoration:underline;}
/* The action row: the primary grows beside the quiet clear button, with a
   visible gap — stacked controls never touch at their rounded edges. */
.ss-actions{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-block-start:16px;}
.ss-actions>.ss-action{flex:1 1 240px;}
.ss-actions>.ss-action>.ss-primary{inline-size:100%;}
/* A comparison table scrolls inside its own box instead of squeezing cells. */
.ss-scroll>table{min-inline-size:560px;}
/* The whole loop keeps to one screen: at the result the paste well folds down. */
[data-capability='ai-text-check'][data-state='result'] .ss-textarea{min-block-size:110px;max-block-size:110px;resize:none;}

/* The home's how-to steps and the figure. */
.ss-steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;margin:18px 0 0;padding:0;list-style:none;}
.ss-step{background:var(--surface);border-radius:var(--radius);padding:18px 20px;}
.ss-step strong{display:block;margin:0 0 6px;}
.ss-figure{margin:18px 0 0;}
.ss-figure img{inline-size:100%;block-size:auto;border-radius:var(--radius);}
.ss-figure figcaption{font-size:14px;color:var(--text-soft);margin-top:8px;}

/* The skip link waits off-screen; focused, it lands inside the page's gutter,
   never at the window's edge. */
.ss-skip{position:fixed;inset-block-start:10px;inset-inline-start:var(--ss-gutter);z-index:80;transform:translateY(calc(-100% - 24px));background:var(--accent);color:var(--on-accent);font-weight:600;font-size:15px;padding:10px 16px;border-radius:var(--radius-small);text-decoration:none;}
.ss-skip:focus-visible{transform:none;}
.ss-header-cta{white-space:nowrap;}
@media (max-width:359px){.ss-header-cta{display:none;}}

/* Chrome: footer groups with room between their links. */
.ss-footer-col ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px;}
.ss-footer-col li{margin:0;}
.ss-footer-title{font-size:15px;margin:0 0 10px;}

/* Inner pages: the page head (display heading on the first screen), the
   pricing cards, the contact form card. One container edge, one type scale. */
.ss-page-head{padding:16px 0 0;}
.ss-page-shell{inline-size:100%;}
.ss-page-head h1{font-size:clamp(34px,4.4vw,50px);margin:0 0 12px;}
.ss-page-lede{font-size:18.5px;color:var(--text-soft);max-inline-size:62ch;margin:0 0 8px;}
.ss-plans{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;margin:18px 0 0;}
.ss-plan{background:var(--surface);border-radius:var(--radius);padding:20px 22px;}
.ss-plan h3{font-size:19px;margin:0 0 10px;}
.ss-plan-price{font-weight:700;font-size:16.5px;margin:0 0 10px;}
.ss-plan ul{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:8px;font-size:15px;color:var(--text-soft);}
.ss-plan li{margin:0;}
.ss-form-wrap{padding-bottom:8px;}
.ss-form-card{max-inline-size:660px;margin-inline:auto;padding:24px 26px;}
.ss-form-card label{display:block;font-size:15px;font-weight:600;color:var(--text-soft);margin:16px 0 6px;}
.ss-form-card label:first-of-type{margin-top:0;}
.ss-form-card input,.ss-form-card select{inline-size:100%;}
.ss-form-card textarea{inline-size:100%;}
.ss-form-actions{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-top:18px;}
.ss-form-status{margin:12px 0 0;font-size:15px;color:var(--text-soft);min-block-size:1.3em;}
.ss-form-status[data-kind='sent']{color:var(--secondary);font-weight:600;}
.ss-form-status[data-kind='error']{color:var(--flag);font-weight:600;}
@media (max-width:980px){.ss-plans{grid-template-columns:repeat(2,minmax(0,1fr));}}
@media (max-width:720px){.ss-steps{grid-template-columns:1fr;}.ss-plans{grid-template-columns:1fr;}}
/* Narrow screens: comparison tables keep their columns wide enough to read —
   a label column never drops below its longest word pair, so plan names
   ("Pro yearly") and term labels wrap at word boundaries, not to 3-4 lines. */
.ss-scroll th,.ss-scroll td{min-inline-size:110px;}
.ss-scroll thead th:first-child,.ss-scroll tbody th{min-inline-size:132px;}
@media (max-width:480px){
  .ss-scroll>table{min-inline-size:0;}
  .ss-scroll th,.ss-scroll td{min-inline-size:104px;font-size:15px;padding:8px 10px;}
  .ss-scroll thead th,.ss-scroll thead th:first-child,.ss-scroll tbody th{min-inline-size:132px;}
  /* The action row stacks; every control spans the card, so the pair shares
     one width instead of one 324px button beside one 78px button. */
  .ss-actions{flex-direction:column;align-items:stretch;}
  .ss-actions>.ss-action,.ss-actions>.ss-secondary{flex:1 1 auto;}
  .ss-actions>.ss-action>.ss-primary,.ss-actions>.ss-secondary{inline-size:100%;}
}
/* The last-updated marker the site's pages commit to. */
.ss-updated{margin:4px 0 0;font-size:14px;color:var(--text-faint);}
@media (prefers-reduced-motion:reduce){.ss-result{animation:none;}.ss-progressbar i{transition:none;}}
`;
