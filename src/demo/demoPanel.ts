/** Botãozinho "Demo" no canto da tela, para trocar de cenário. Não faz parte do visual do app. */
export function mountDemoPanel(actions: { label: string; run: () => void }[]) {
  document.getElementById('demo-panel')?.remove();

  const panel = document.createElement('details');
  panel.id = 'demo-panel';
  const style = document.createElement('style');
  style.textContent = `
    #demo-panel { position: fixed; left: 12px; bottom: 12px; z-index: 40; font-size: 13px; color: #1c1342; }
    #demo-panel summary { width: max-content; padding: 5px 12px; border-radius: 999px; background: #f4f1ff; opacity: .65; cursor: pointer; list-style: none; font-weight: 600; }
    #demo-panel[open] summary, #demo-panel summary:hover { opacity: 1; }
    #demo-panel div { position: absolute; left: 0; bottom: calc(100% + 8px); display: grid; width: max-content; padding: 6px; border-radius: 12px; background: #f4f1ff; box-shadow: 0 12px 30px rgba(5, 2, 20, .6); }
    #demo-panel button { padding: 8px 12px; border: 0; border-radius: 8px; background: none; text-align: left; }
    #demo-panel button:hover { background: #e0d8ff; }
  `;
  const summary = document.createElement('summary');
  summary.textContent = 'Demo';
  const menu = document.createElement('div');
  for (const { label, run } of actions) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.onclick = () => {
      panel.open = false;
      run();
    };
    menu.append(button);
  }
  panel.append(style, summary, menu);
  document.body.append(panel);
}
