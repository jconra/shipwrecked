var loadcan = document.getElementById("loadMenu");
var loadctx = loadcan.getContext('2d');
var lcw = loadcan.width = window.innerWidth;
var lch = loadcan.height = window.innerHeight;
loadctx.textAlign = "center";
var loadvar = {
  counter:0, 
  shipAngle:0, 
  angleDir:0.002, 
  img:document.createElement("img"),
  rain:[]  
};
loadvar.img.src = "/images/ship.png";

function centerButton() {
  document.getElementById("loadButton").style["left"]=(window.innerWidth/2-100)+"px";
}

function drawLoadingTitle() {
  loadctx.font="100px Arial";
  loadctx.fillStyle="white";
  loadctx.fillText("Shipwrecked",lcw/2,150);
}

function animateLoadScreen() {
  loadvar.counter += .1;
	var grd=loadctx.createLinearGradient(0,0,0,lch/2);
	grd.addColorStop(0,"#222222");
	grd.addColorStop(1,"#444444");
	loadctx.fillStyle=grd;
	loadctx.fillRect(0,0,lcw,lch/2);	
  drawLoadingTitle();


  var clrs = ["rgb(0,0,40)","rgba(0,0,70,.5)","rgba(0,10,90,.5)","rgba(0,20,110,.5)","rgba(0,30,130,.5)","rgba(0,40,150,.5)"];
  var shipC = 323;
  if (Math.random() > .99) {
    clrs = ["blue","rgb(0,30,255)","rgb(0,40,255)","rgb(5,50,255)","rgb(10,70,255)","rgb(15,100,255)"];
    loadctx.strokeStyle="white";
    drawLoadingLightning(lcw*Math.random(),0,22);
    shipC = 0;
  }

	drawLoadingWaves(lch/2-50,loadvar.counter/8,clrs[0],clrs[1]);
	drawLoadingWaves(lch/2-25,-loadvar.counter/7,clrs[0],clrs[2]);
	drawLoadingShip(shipC);
  drawLoadingWaves(lch/2,loadvar.counter/6,clrs[0],clrs[3]);
	drawLoadingWaves(lch/2+25,-loadvar.counter/5,clrs[0],clrs[4]);
	drawLoadingWaves(lch/2+50,loadvar.counter/4,clrs[0],clrs[5]);
  drawLoadingRain(clrs[5]);
  if (document.getElementById("loadMenu").style["display"] != "none")
    window.requestAnimationFrame(animateLoadScreen);
  drawLoadingBar();
}

function drawLoadingBar() {
  var total = models.length + textures.length;
  loadctx.fillStyle = "#000044";
  loadctx.strokeStyle = "#99BBFF";
  loadctx.rect(lcw*.3,lch*.8,lcw*.4,40);
  loadctx.fill();
  loadctx.stroke();
  loadctx.fillStyle = "#00AA00";
  loadctx.fillRect(lcw*.3,lch*.8,lcw*.4-lcw*.4*(assets.length/total),40);
  if (lastloaded != undefined) {
    loadctx.font = "20px Arial";
    loadctx.fillStyle = "white";
    loadctx.fillText(lastloaded,lcw/2,lch*.8+22);
  }
}

function drawLoadingShip(shipC) {
  loadvar.shipAngle += loadvar.angleDir;
  if (loadvar.shipAngle > 0.1745 || loadvar.shipAngle < -0.1745) loadvar.angleDir *= -1;
  loadctx.translate((lcw/2), (lch/2));
  loadctx.rotate(loadvar.shipAngle);
  loadctx.drawImage(loadvar.img,shipC,0,320,300,-160,-270,320,300);
  loadctx.rotate(-loadvar.shipAngle);
  loadctx.translate(-(lcw/2), -(lch/2));
}

function drawLoadingRain(clr) {
  loadctx.fillStyle=clr;
  for (var i=0; i<loadvar.rain.length; i++) {
    loadctx.beginPath();
    loadctx.arc(loadvar.rain[i].x,loadvar.rain[i].y,4,0,Math.PI*2);
    loadctx.fill();
    loadvar.rain[i].y += 7;
    loadvar.rain[i].x += 3;
    if (loadvar.rain[i].y > lch/2) {
      loadvar.rain[i].y = 0;
      loadvar.rain[i].x = (lcw+200)*Math.random()-200;
    }
  }
  loadctx.beginPath();
}

function drawLoadingLightning(x,y,w) {
  loadctx.beginPath();
  loadctx.lineWidth=w;
  loadctx.moveTo(x,y);
  x += 100*Math.random()-50;
  y += 20*Math.random()+lch/10;
  loadctx.lineTo(x,y);
  loadctx.stroke();
  if (w-3 < 1) return;
  drawLoadingLightning(x,y,w-5);
  drawLoadingLightning(x,y,w-5);  
}

function drawLoadingWaves(y,count,clr1,clr2) {
	y += Math.sin(count);
	var grd=loadctx.createLinearGradient(0,y+150,0,y);
	grd.addColorStop(0,clr1);
	grd.addColorStop(1,clr2);
	loadctx.fillStyle=grd;

	loadctx.beginPath();
	loadctx.moveTo(-92-(count*10)%92,y);
  for (var i=0,len=lcw/92+2; i<len; i++) {
	  loadctx.lineTo(92*i-(count*10)%92-46,y-60*(.3+Math.abs(Math.sin(count))/2));
	  loadctx.lineTo(92*i-(count*10)%92,y);
  }
  loadctx.lineTo(lcw,lch);
  loadctx.lineTo(0,lch);
  loadctx.fill();
}

function toggleLoadButton() {
var d = document.getElementById("lowGraphics");
d.className = (d.className == "button load on")? "button load off":"button load on";
}
