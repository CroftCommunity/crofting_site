// The script on the Usage data page: counts the page, then draws the shared panel in place of the
// words that stand there when no script runs. The panel shows everything counting holds.
import { ONCE_A_DAY_NOTE, RECEIVER_SCOPE, renderPanel } from 'croft-pwa/tally';
import { count } from './app.mjs';
import { REGISTRY } from './registry.mjs';

count(({ tally, sharing, destination, firstReport }) => {
  const panel = renderPanel({
    tally,
    sharing,
    registry: REGISTRY,
    destination: destination.label,
    requestNote: destination.requestNote,
    // False in a build with no receiver: the panel then says "logged", never "sent".
    delivers: destination.delivers,
    countersNote: ONCE_A_DAY_NOTE,
    classes: { button: 'button button--plain', primaryButton: 'button' },
  });
  const scope = document.createElement('p');
  scope.textContent = RECEIVER_SCOPE;
  document.getElementById('usage-data')?.replaceChildren(scope, panel.element);
  void firstReport.then(panel.redraw);
});
