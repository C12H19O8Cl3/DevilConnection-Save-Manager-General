// import VConsole from 'vconsole'
import { createApp } from 'vue'

import App from '../App.vue'
import { info, errorDialog, resPaths } from './context.js'
import documentList from '../assets/documents/list.json'

import '../css/styles-global.css';
import '../css/styles-message.css';
import '../css/styles-file-dropzone.css';
import '../css/styles-vue-animation.css';
import '../css/styles-home.css';
import '../css/styles-sf.css';
import '../css/styles-tyrano-sav.css';
import '../css/styles-editor-documents.css';


// new VConsole();

async function init() {
  Object.assign(info, {
    fInfo: await fetch(resPaths.f).then(resp => resp.json()),
    sfInfo: await fetch(resPaths.sf).then(resp => resp.json()),
    ...await fetch(resPaths.collection).then(resp => resp.json())
  });

  createApp(App, { documentList }).mount('#app');

  document.querySelector('#app').style.display = 'flex'
}

init().catch(console.error);

window.onerror = (message, source, lineno, colno, error) => {
  errorDialog.details = [
    { label: 'Error message: ', value: String(message) },
    { label: 'Error source: ', value: String(source) },
    { label: 'Error line: ', value: String(lineno) },
    { label: 'Error column: ', value: String(colno) },
    { label: 'Error object: ', value: String(error) }
  ];
  errorDialog.open = true;
  return true;
};

//throw new Error('ccc');
