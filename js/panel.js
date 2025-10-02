//Panel Code to create and update the GUI

//Main canvas area on the bottom to contain the buttons and health bars
var canvas = document.getElementById("panel");
var ctx = canvas.getContext('2d');
var cw = canvas.width = window.innerWidth;
var ch = canvas.height = 300;
ctx.font="25px Arial";
fontSize = 25;
while (ctx.measureText("Health").width > cw*.05) {
  fontSize -= 1;
  ctx.font=fontSize+"px Arial";
}

//Thin little canvas on the top of the screen
var score = document.getElementById("score");
var stx = score.getContext('2d');
var sw = score.width = window.innerWidth;
var sh = score.height = 30;
stx.font="22px Arial";

//Get the Buttons image loaded up
var buttons = document.createElement("IMG");
buttons.src = "/images/buttons.png";
buttons.onload = function(){createGray()};
var gCan = document.createElement('canvas');

//This takes the full color image of the buttons and makes a grayscale copy
function createGray() {
  var gtx = gCan.getContext('2d');
  gCan.width = 600;
  gCan.height = 120;
  gtx.drawImage(buttons,0,0);
  var imageData = gtx.getImageData(0,0,500,120);
  var data = imageData.data;
  for (var i=0; i<data.length; i+=4) {
    var brightness = 0.34*data[i] + 0.5*data[i+1] + 0.16 * data[i+2];
    data[i] = brightness;
    data[i+1] = brightness;
    data[i+2] = brightness;
  }
  gtx.putImageData(imageData,0,0);
  updatePanel();
}

//This draws the "fancy" shape that makes up the panel on the bottom
function updatePanel() {
  ctx.clearRect(0,0,cw,ch);
  ctx.beginPath();
  ctx.moveTo(0,100);
  ctx.lineTo(cw*.25,100);
  ctx.lineTo(cw*.25+30,130);
  ctx.lineTo(cw*.75-30,130);
  ctx.lineTo(cw*.75,100);
  ctx.lineTo(cw,100);
  ctx.lineTo(cw,ch);
  ctx.lineTo(0,ch);
  ctx.lineTo(0,1000);
  var grd=ctx.createLinearGradient(0,100,0,300);
  grd.addColorStop(0,"#555555");
  grd.addColorStop(.3,"#777777");
  grd.addColorStop(1,"#000000");
  ctx.fillStyle=grd;
  ctx.fill();
  ctx.strokeStyle="#000000";
  ctx.stroke();

  drawSettings(10,cw*.25-20);
  drawButtons(cw*.25+40, cw*.5-80);
  statusBars(cw*.75+10,cw*.25-20);
  warningIcons();
}

//This draws the info messages to the screen
function message() {
  ctx.clearRect(0,0,cw,100);
  if (msg.expire < (new Date()).getTime()) msg.text = "";
  if ("size" in msg) ctx.font = msg.size+"px Arial";
  else ctx.font = "40px Arial";
  var width = ctx.measureText(msg.text).width;
  ctx.lineWidth=2;
  ctx.fillStyle="#ffffff";
  ctx.strokeStyle="#000000";
  var yVal = ("size" in msg && msg.size > 80)? 80:50
  ctx.fillText(msg.text,cw/2 - width/2, yVal);
  ctx.strokeText(msg.text,cw/2 - width/2, yVal);
  warningIcons();
}

//Draws the buttons that are in the bottom left
function drawSettings(x,w) {
  ctx.beginPath();
  ctx.fillStyle="#222222";
  ctx.fillRect(x,110,w,280);
}

//This draws all the crafting buttons, they can either be green or gray
function drawButtons(x,w) {
  ctx.fillStyle="#222222";
  ctx.fillRect(x,140,w,250);
  for (var i=0; i<5; i++) {
    for (var j=0; j<2; j++) {
      if (buttonAry[i*2+j])
      ctx.drawImage(buttons, i*100, j*60, 99, 60, x+w*.02+(w*.197)*i, 150+70*j, (w*.177), 60);
      else
      ctx.drawImage(gCan, i*100, j*60, 99, 60, x+w*.02+(w*.197)*i, 150+70*j, (w*.177), 60);
    }
  }
}

// This section draws the health and hunger bars
function statusBars(x,w) {
  ctx.fillStyle="#222222";
  ctx.fillRect(x,110,w,280);
  var bar = cw*.04;
  ctx.font=fontSize+"px Arial";
   
  ctx.fillStyle="#00ff00";
  ctx.fillText("Health",x+w/3-ctx.measureText("Health").width/2,270);
  ctx.fillRect(x+w/3-bar/2,130+(100-player.health),bar,player.health);
  
  ctx.fillStyle="#ffa500";
  ctx.fillText("Hunger",x+w*2/3-ctx.measureText("Hunder").width/2,270);
  ctx.fillRect(x+w*2/3-bar/2,130+(100-player.hunger),bar,player.hunger);
}

function warningIcons() {
  var fireDistance = (backpack.campfire)? campfire.position.distanceTo(player.pos.position):16;
  if (temperature < 15 && fireDistance > 15 && !backpack.clothes) 
    ctx.drawImage(buttons,502,0,60,60, cw-80,0,60,60);
  if (player.bleed > 0) 
  ctx.drawImage(buttons, 565, 0, 35, 60, cw-150, 0, 35, 60);
}

//This updates the amount of resources the player has on the top of the screen
function updateScore() {
  grd=ctx.createLinearGradient(0,0,0,30);
  grd.addColorStop(0,"#222222");
  grd.addColorStop(.7,"#777777");
  grd.addColorStop(1,"#555555");
  stx.fillStyle=grd;
  stx.fillRect(0,0,sw,sh);
  stx.fillStyle="#ffffff";
  stx.fillText(backpack.stones, 60, 21);
  stx.fillText(backpack.sticks, 180, 21);
  stx.fillText(backpack.boards, 300, 21);
  stx.fillText(backpack.rope, 420, 21);
  stx.fillText(backpack.leather, 540, 21);
  stx.fillText(backpack.food, 660, 21);
  stx.drawImage(buttons,500,60,50,30,10,1,50,28);
  stx.drawImage(buttons,550,60,50,30,130,1,50,28);
  stx.drawImage(buttons,500,90,50,30,250,1,50,28);
  stx.drawImage(buttons,550,90,50,30,370,1,50,28);
  stx.drawImage(buttons,600,0,30,30,490,1,30,28);
  stx.drawImage(buttons,600,30,30,30,610,1,30,28);
  sunAngle = Math.atan2(sun.position.x, sun.position.y);
  var time = Math.floor(((Math.PI+sunAngle)/(Math.PI*2))*2400);
  var hour = ((Math.floor(time/100)-1)%12+1);
  var min = Math.floor((time-(Math.floor(time/100)*100))*6/10);
  if (min < 10) min = "0"+min;
  var m = (time < 1200)? " AM":" PM";
  stx.fillStyle="white";
  stx.fillText(hour+":"+min+m,cw-90,21);
}

//This function is called when the mouse is clicked in the area with
//The crafting Buttons. Each button will have its own nested conditions
function panelClick(e) {
  if (count == 0) return;
  if (event.clientX < cw*.25) return;
  var w = cw*.5-80;
  var x = Math.floor((event.clientX-(cw*.25+40+w*.02))/(w*.197));
  var y = Math.floor((event.clientY-(window.innerHeight-150))/70);
  if (x == 0) {
    if (y == 0) {
      //The user clicked to make a LeanTo
      if (backpack.sticks > 9 && backpack.stones > 9) {
        if (backpack.leanto) text = "You already have a shelter";
        else {
          text = "Place your new Lean-To";
          backpack.sticks -= 10;
          backpack.stones -= 10;
          placeObject = leanto;
          scene.add(leanto);
          objects.push(leanto);
          backpack.leanto = true;
        }
      } else text = "You need 10 Stones and 10 Sticks";
    } else if (y == 1) {
      //The user clicked to make an axe
      if (backpack.leanto && backpack.sticks > 4 && backpack.stones > 0) {
        if (backpack.axe) text = "You already have an axe";
        else {
          text = "You now have an axe!";
          backpack.sticks -= 5;
          backpack.stones -= 1;
          equip(axe); 
          stats.player.attackDmg = 21;
          backpack.axe = true;
        }
      } else text = "You need Lean-To, 5 Sticks and 1 Stone.";
    }
  } else if (x == 1) {
    if (y == 0) {
      //The user clicked to make a Twig Hut
      if (backpack.leanto && backpack.sticks > 9 && backpack.boards > 9) {
        if (backpack.twighut) text = "You already have a shelter";
        else if (player.pos.position.distanceTo(leanto.position) > 30) 
          text = "Please go to your Lean-To to upgrade.";
        else {
          text = "Upgraded to Twig Hut";
          backpack.sticks -= 10;
          backpack.boards -= 10;
          backpack.twighut = true;
          removeMesh(leanto); 
          scene.add(twighut);
          objects.push(twighut);
          placeObject = twighut;
        }
      } else text = "You need Lean-To, 10 Sticks and 10 Boards.";
    } else if (y == 1) {
      //The user clicked to make a Spear
      if (backpack.twighut && backpack.sticks > 4 && backpack.stones > 0) {
        if (backpack.spear) text = "You already have a spear";
        else {
          text = "You now have a spear!";
          backpack.sticks -= 5;
          backpack.stones -= 1;
          equip(spear);        
          backpack.spear = true;
          stats.player.attackDmg = 34;
          stats.player.attackRange = 7;
        }
      } else text = "You need Twig Hut, 5 Sticks and 1 Stone."
    }
  } else if (x == 2) {
    if (y == 0) {
      //The user clicked to make a cottage
      if (backpack.twighut && backpack.stones > 9 && backpack.boards > 9) {
        if (backpack.cottage) text = "You already have a cottage";
        else if (player.pos.position.distanceTo(twighut.position) > 30)
          text = "Please go to your Twig Hut to upgrade.";
        else {
          text = "Upgraded to Cottage";
          backpack.stones -= 10;
          backpack.boards -= 10;
          backpack.cottage = true;
          removeMesh(twighut); 
          scene.add(cottage);
          objects.push(cottage);
          placeObject = cottage;
        }
      } else text = "You need Twig Hut, 10 Stones, and 10 Boards.";
    } else if (y == 1) {
      //The user clicked to make a bow
      if (backpack.cottage && backpack.sticks > 4 && backpack.rope > 2) {
        if (backpack.bow) text = "You already have a bow";
        else {
          text = "You now have a Bow!";
          backpack.sticks -=5;
          backpack.rope -=3;
          backpack.bow = true;
          equip(bow);
          stats.player.attackDmg;
          stats.player.attackRange=80;
        }
      } else text = "You need CottAge, 5 sticks, and 3 Rope.";
    }
  } else if (x == 3) {
    if (y == 0) {
      //The user clicked to make Clothes
      if (backpack.cottage && backpack.leather > 3 && backpack.rope > 1) {
        if (backpack.clothes) text = "You already have leather clothes";
        else {
          text = "You now have leather clothes!";
          backpack.leather -= 4;
          backpack.rope -= 2;
          backpack.clothes = true;
          player.mesh.material.map = player.leatherTexture;
        }
      } else text = "You need Cottage, 4 leather, and 2 Rope.";
    } else if (y == 1) {
      //The user clicked to make a campfire
      if (backpack.leanto && backpack.stones > 4 && backpack.sticks > 4) {
        text = "You now have a campfire!";
        backpack.campfire = true;
        backpack.stones -= 5;
        backpack.sticks -= 5;
        scene.add(campfire);
        objects.push(campfire.pit);
        placeObject = campfire;
      } else text = "You need a Lean-To, 5 Stones, and 5 Sticks.";
    }
  } else if (x == 4) {
    if (y == 0) {
      //The user clicked to make a boat
      if (backpack.cottage && backpack.boards > 9 && backpack.rope > 4) {
        text = "You now have a boat!";
        backpack.boat = true;
        backpack.boards -= 10;
        backpack.rope -= 5;
        scene.add(boat);
        objects.push(boat);
        placeObject = boat;
      } else text = "You need a Cottage, 10 Boards, and 5 Rope.";
    } else if (y == 1) {
      //The user clicked to make a bandage
      if (backpack.twighut && backpack.rope > 0) {
        text = "You used a bandage to restore health and stop bleeding";
        player.health += 20;
        if (player.health > 100) player.health = 100;
        player.bleed = 0;
        backpack.rope -= 1;
      } else text = "You need a Twig Hut, and 1 Rope.";
    }
  } else text = "Button not yet avalible";
  msg = {text:text,expire:(new Date()).getTime()+4000,size:50};
  buttonCheck();
  updateScore();
  updatePanel();
  message();
}

//This gets called when the user presses the pause button
function togglePause() {
  if (paused) {
    paused = false;  
    animate(); 
    msg = {text:"PAUSED",expire:(new Date()).getTime()};
    document.getElementById("pauseButton").innerText = "Pause";
  } else {
    paused = true; 
    msg = {text:"PAUSED",expire:(new Date()).getTime()+10000000,size:100};
    document.getElementById("pauseButton").innerText = "Resume";
  }
}

//This gets called if the user needs to click "Low Graphics" to disable shadows
function toggleShadows() {
  useShadows = !useShadows;
  if (useShadows) console.log("Turning Shadows On");
  else console.log("Turning Shadows Off");
  renderer.shadowMap.enabled = useShadows;
  if (useShadows == false) renderer.clearTarget( sun.shadowMap );
  sun.castShadow = useShadows;
  for (var i=1, len=scene.children.length; i<len; i++) {
    scene.children[i].castShadow = useShadows;
    if ("material" in scene.children[i]) {
      scene.children[i].material.needsUpdate = true;
    }  
  }
}
