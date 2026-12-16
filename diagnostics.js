// SkiVision AI V6.5.5 - gate ghosting diagnostic, no model initialization.
// Draws the exact three stages used to locate contamination.
export function createGateDiagnostics({mount = document.body, width = 640, height = 360} = {}) {
  const section = document.createElement('section');
  section.id = 'gate-diagnostics';
  section.style.cssText = 'margin:20px 0;padding:16px;border:1px solid #4b7185;border-radius:12px;background:#142d42;color:#eef8ff';
  const heading = document.createElement('h2');
  heading.textContent = 'V6.5.5 · Gate Ghosting Diagnosis';
  section.append(heading);
  const grid = document.createElement('div');
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px';
  section.append(grid);
  const panels = {};
  for (const [key, title] of [['source','B original frame'],['mask','MediaPipe raw mask'],['layer','Mapped B layer (transparent background)']]) {
    const wrapper = document.createElement('div');
    const label = document.createElement('h3');label.textContent = title;
    const canvas = document.createElement('canvas');canvas.width = width;canvas.height = height;
    canvas.style.cssText = 'width:100%;height:auto;background:#222d38;border-radius:6px';
    wrapper.append(label,canvas);grid.append(wrapper);panels[key] = canvas;
  }
  const note = document.createElement('p');note.id = 'gate-diagnostics-status';note.setAttribute('role','status');
  note.textContent = 'Waiting for an analyzed frame.';section.append(note);
  mount.append(section);
  function drawSource(source) {
    const ctx=panels.source.getContext('2d');ctx.clearRect(0,0,width,height);
    if (source instanceof ImageData) ctx.putImageData(source,0,0);
    else if (source) ctx.drawImage(source,0,0,width,height);
  }
  function drawMask(mask) {
    const ctx=panels.mask.getContext('2d');ctx.clearRect(0,0,width,height);
    if (!mask || mask.length !== width*height) return;
    const rgba=new Uint8ClampedArray(width*height*4);
    for(let i=0;i<mask.length;i++) {const j=i*4;rgba[j]=rgba[j+1]=rgba[j+2]=255;rgba[j+3]=mask[i];}
    ctx.putImageData(new ImageData(rgba,width,height),0,0);
  }
  function drawLayer(layer) {
    const ctx=panels.layer.getContext('2d');ctx.clearRect(0,0,width,height);
    if (layer instanceof ImageData) ctx.putImageData(layer,0,0);
    else if (layer) ctx.drawImage(layer,0,0,width,height);
  }
  return {
    update({source,rawMask,mappedLayer,timeA,timeB}={}) {
      drawSource(source);drawMask(rawMask);drawLayer(mappedLayer);
      note.textContent = `A: ${Number.isFinite(timeA)?timeA.toFixed(2):'?'}s | B: ${Number.isFinite(timeB)?timeB.toFixed(2):'?'}s. Check the same gate in all three panels.`;
    },
    element:section
  };
}
