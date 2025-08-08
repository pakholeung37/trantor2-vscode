(function(){
  const vscode = acquireVsCodeApi();

  function render(json){
    const pre = document.getElementById('content');
    pre.textContent = JSON.stringify(json, null, 2);
  }

  window.addEventListener('message', (event) => {
    const msg = event.data;
    switch(msg.type){
      case 'set-data':
        render(msg.value);
        break;
    }
  });

  // Notify ready
  vscode.postMessage({ type: 'ready' });
})();
