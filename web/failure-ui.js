(function () {
  const field = (id) => document.getElementById(id);
  let dirty = false;
  field('failure-form').addEventListener('submit', (event) => event.preventDefault());
  field('failure-form').addEventListener('input', () => { dirty = true; });
  field('failure-form').addEventListener('change', () => { dirty = true; });
  window.addEventListener('beforeunload', (event) => { if (dirty) { event.preventDefault(); event.returnValue = ''; } });
  function download(format) {
    try {
      if (!field('failure-form').reportValidity()) return;
      const input = Object.fromEntries(['reviewer', 'team', 'stage', 'os', 'nodeVersion', 'npmVersion', 'command', 'errorOutput', 'notes'].map((id) => [id, field(id).value]));
      const report = validateFailureFeedback(buildFailureFeedback(input));
      const text = format === 'json' ? JSON.stringify(report, null, 2) + '\n' : failureMarkdown(report);
      const url = URL.createObjectURL(new Blob([text], { type: format === 'json' ? 'application/json' : 'text/markdown;charset=utf-8' }));
      const link = document.createElement('a'); link.href = url;
      link.download = 'swft-setup-failure-' + new Date().toISOString().replace(/[:.]/g, '-') + (format === 'json' ? '.json' : '.md');
      document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      dirty = false;
      field('status').textContent = 'Download requested. Check your downloads and return the file through the integration group.';
    } catch (error) { field('status').textContent = error.message; }
  }
  field('json').onclick = () => download('json'); field('markdown').onclick = () => download('md');
})();
