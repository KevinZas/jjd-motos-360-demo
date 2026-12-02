// Geometría ilustrativa proyectada desde coordenadas tridimensionales.
window.createMotoViewer = function (canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Canvas no disponible");
  let yaw = 0.26;
  let zoom = 1;
  let focus = [0, 0.88, 0];
  let model;
  let exploded = false;
  let partOffset = [0,0,0];
  const faces = [];
  const add = (points, color) => faces.push({points, color, offset:partOffset});
  function tube(a, b, radius, colors, segments = 10) {
    const axis = b.map((value, i) => value - a[i]);
    const length = Math.hypot(...axis);
    const unit = axis.map(value => value / length);
    const cross = (u, v) => [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
    const normal = cross(unit, Math.abs(unit[2]) > 0.8 ? [0,1,0] : [0,0,1]);
    const side = normal.map(value => value / Math.hypot(...normal));
    const up = cross(unit, side);
    const circle = center => Array.from({length:segments}, (_, j) => {
      const t = 2 * Math.PI * j / segments;
      return center.map((v,i) => v + radius * (side[i]*Math.cos(t) + up[i]*Math.sin(t)));
    });
    const start = circle(a), end = circle(b);
    add(start, colors[0]); add(end, colors[0]);
    start.forEach((p,i) => {
      const next = (i+1)%segments;
      add([p,start[next],end[next],end[i]], colors[i%colors.length]);
    });
  }
  function body(x0,x1,y0,y1,z0,z1,color) {
    const a = [x0,y0,z0], b = [x1,y0,z0], c = [x1,y0,z1], d = [x0,y0,z1];
    const e = [x0+.12,y1,z0*.78], f = [x1-.1,y1,z0*.78], g = [x1-.1,y1,z1*.78], h = [x0+.12,y1,z1*.78];
    [[a,b,c,d],[e,f,g,h],[a,b,f,e],[b,c,g,f],[c,d,h,g],[d,a,e,h]].forEach((face,i) => add(face,i===0 ? "#192336" : color));
  }
  function wheel(x) {
    const y = .54;
    const point = (t,s) => [x+(.45+.09*Math.cos(s))*Math.cos(t),y+(.45+.09*Math.cos(s))*Math.sin(t),.115*Math.sin(s)];
    for (let i=0;i<32;i++) {
      const a=i*Math.PI/16,b=(i+1)*Math.PI/16;
      for (let j=0;j<8;j++) {
        const c=j*Math.PI/4,d=(j+1)*Math.PI/4;
        add([point(a,c),point(b,c),point(b,d),point(a,d)],j%3===0 ? "#374454" : "#131924");
      }
    }
    for (let i=0;i<7;i++) {
      const t=i*2*Math.PI/7;
      tube([x,y,0],[x+.39*Math.cos(t),y+.39*Math.sin(t),0],.025,["#798da6","#b4c5d4"],6);
    }
    tube([x,y,-.12],[x,y,.12],.115,["#a5b5c8","#53647f"],16);
  }
  function build() {
    faces.length = 0;
    const steel = ["#c4d5e8","#869ab2","#455974"];
    const frame = [model.color,"#273a63"];
    partOffset=[-.55,-.13,0];wheel(-1.42);
    partOffset=[.55,-.13,0];wheel(1.48);
    partOffset=[0,0,0];
    for (const z of [-.19,.19]) {
      tube([1.48,.54,z],[.87,1.62,z],.06,steel);
      tube([-1.42,.54,z],[-.24,.72,z],.06,steel);
      tube([-.92,1.18,z],[.42,.59,z],.055,frame);
      tube([.42,.59,z],[.87,1.55,z],.06,frame);
    }
    tube([.85,1.65,-.43],[.85,1.65,.43],.047,steel);
    tube([-1.45,.57,.18],[-.3,.59,.18],.031,["#a98257","#584435"]);
    tube([-.24,.57,-.28],[-1.16,.77,-.29],.078,steel);
    if (model.shape.rearShock) for(const z of [-.24,.24]) tube([-1.21,.56,z],[-.9,1.19,z],.055,steel);
    partOffset=[0,-.41,0];
    body(-.43,.43,.59,1.11,-.25,.25,"#71849a");
    partOffset=[.17,.41,0];
    body(-.37,.83,1.08,1.08+model.shape.tankHeight,-.37,.37,model.color);
    partOffset=[-.3,.41,0];
    body(-1.41,-.28,1.17,1.34,-.26,.26,"#2b3548");
    body(-1.54,-.67,1.01,1.18,-.22,.22,model.color);
    partOffset=[.29,.31,0];
    body(.78,1.11,1.23,1.51,-.2,.2,"#a3edff");
    if (model.shape.fairing) body(.62,1.03,1.51,1.79,-.17,.17,"#366987");
    if (model.shape.fairing===2) body(.15,1.07,.82,1.24,-.39,.39,model.color);
  }
  function draw() {
    const {width,height} = canvas;
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    const unit = Math.min(width/5,height/2.7)*zoom*(exploded ? .82 : 1);
    function project([x,y,z]) {
      const rx = x-focus[0], ry = y-focus[1], rz = z-focus[2];
      const depth = rx*sin + rz*cos;
      const factor = 1 / Math.max(.55,1-depth*.095);
      return [width/2+(rx*cos-rz*sin)*unit*factor,height/2-(ry-depth*.23)*unit*factor,depth+ry*.23];
    }
    ctx.clearRect(0,0,width,height);
    ctx.fillStyle="#091019aa";
    const ground=project([0,.025,0]);
    ctx.beginPath();
    ctx.ellipse(ground[0],ground[1],unit*1.85,unit*.14,0,0,Math.PI*2);
    ctx.fill();
    const projected = faces.map(face => {
      const points = face.points.map(point => project(point.map((value,i) => value*(i===0 ? model.shape.wheelbase : 1)+(exploded ? face.offset[i] : 0))));
      return {points,color:face.color,depth:points.reduce((sum,p) => sum+p[2],0)/points.length};
    });
    projected.sort((a,b) => a.depth-b.depth).forEach(({points,color}) => {
      ctx.beginPath();
      ctx.moveTo(...points[0].slice(0,2));
      points.slice(1).forEach(point => ctx.lineTo(...point.slice(0,2)));
      ctx.closePath();
      ctx.fillStyle=color;
      ctx.fill();
      ctx.strokeStyle=color;
      ctx.lineWidth=.65;
      ctx.stroke();
    });
    if(zoom>1 && focus[1]!==.88) {
      ctx.beginPath();
      ctx.arc(width/2,height/2,12,0,2*Math.PI);
      ctx.lineWidth=2;
      ctx.strokeStyle="#54e1ff";
      ctx.stroke();
    }
  }
  let start;
  canvas.addEventListener("pointerdown", event => {
    if (event.button !== 0 || !event.isPrimary) return;
    start = event.clientX;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", event => {
    if (start === undefined || !event.isPrimary) return;
    yaw += (event.clientX-start)*.012;
    start = event.clientX;
    draw();
  });
  canvas.addEventListener("lostpointercapture", () => {start=undefined});
  return {
    setModel(value) {model=value; build(); draw()},
    turn(angle) {yaw+=angle; draw()},
    zoom(factor) {zoom=Math.max(.65,Math.min(3,zoom*factor)); draw()},
    look(at) {focus=[at[0]*model.shape.wheelbase,at[1],at[2]]; zoom=2.15; yaw=.26; draw()},
    explode(active) {this.reset();exploded=active;draw()},
    reset() {yaw=.26;zoom=1;focus=[0,.88,0];exploded=false;draw()}
  };
};
