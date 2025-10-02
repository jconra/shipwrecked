window.addEventListener( 'keydown', function(e){onKey(e.keyCode,true)}, false );
window.addEventListener( 'keyup', function(e){onKey(e.keyCode,false)}, false );
window.addEventListener( 'mousedown', click, false );
window.addEventListener( 'mousemove', mouseMove, false);
window.addEventListener( 'mouseup', mouseUp, false);
window.addEventListener( "contextmenu",function(e) {e.preventDefault();})

window.addEventListener( "touchstart", function(e){onTouchStart(e);}, false);
window.addEventListener( "touchend", function(e) {onTouchEnd(e);}, false);
window.addEventListener( "touchmove", function(e) {onTouchMove(e);}, false);

window.addEventListener( "wheel", function(e) {onScroll(e);}, false);

function onScroll(event) {
  if (paused) return;
  camera.position.multiplyScalar(1+event.deltaY/2000);
}

function onTouchStart(event) {
  touch.x = event.touches[0].pageX;
  touch.y = event.touches[0].pageY;
  touch.down = (new Date()).getTime();
}

function onTouchMove(event) {
  m = {x:event.touches[0].pageX, y:event.touches[0].pageY};
       player.head.rotation.y+=(touch.x-m.x)/300;
       player.head.rotation.x-=(touch.y-m.y)/300;
       touch.y = m.y;
       touch.x = m.x;
}

function onTouchEnd(event) {
  touch.down = -1;
}


function mouseUp(event) {mouseDown = false;}
function mouseMove(event) {
  if (paused) return;
  if (mouseDown) {
    m = {x:event.clientX, y:event.clientY};
    player.mesh.rotation.y+=(mouse.x-m.x)/200;
    player.head.rotation.y+=(mouse.x-m.x)/200;
    player.head.rotation.x+=(mouse.y-m.y)/200;
    mouse.y = m.y;
    mouse.x = m.x;
    checkCameraHeight();
  } else {
    if (placeObject != undefined) {
      mouse.x =  ( event.clientX / renderer.domElement.clientWidth ) * 2 - 1;
      mouse.y = -( event.clientY / renderer.domElement.clientHeight ) * 2 + 1;
      raycaster.setFromCamera( mouse, camera );
      var intersects = raycaster.intersectObjects( [land] );
      if (intersects.length < 1) return;
      placeObject.position.copy(intersects[0].point); 
      placeObject.rotation.copy(player.mesh.rotation);
      placeObject.rotateY(Math.PI/2);
      if (placeObject.material.name == "boat") placeObject.position.y = 5.5; 
    }
  }
}

function checkCameraHeight() {
  var vector = getCameraCoords(); 
  while (vector.y < (getHMap(vector.x, vector.z)+5)) {   
    player.head.rotation.x-=.001;
    vector = getCameraCoords();
  }
}

function getHMap(x,z) {
  x = Math.floor(((x+500)/1000)*size);
  z =  Math.floor(((z+500)/1000)*size);
  if (x < 0 || x >= size || z < 0 || z >= size) return 0;
  return heightmap[x][z]*80;
}

function getCameraCoords() {
  player.pos.updateMatrixWorld();
  return (new THREE.Vector3()).setFromMatrixPosition( camera.matrixWorld );
}

function click(event) {
  if (event.clientY > window.innerHeight - 200)
    panelClick(event);
  else if (paused) return;
  else if (event.button == 0) {
    //If an object is waiting to be placed (such as a shelter or boat)
    if (placeObject != undefined) {
      if (placeObject.material.name == "boat") {
        if (getHRay(placeObject.position.x, placeObject.position.z) > 3) {
          msg = {text:"Put the boat in the water!", expire:(new Date()).getTime()+4000, size:50};
          return;
        } else {
          placeObject.position.y = 5.5;
          boat.rotation.set(0,0,0);
        }
      }
      if ("solid" in placeObject)
        addSolids(placeObject, placeObject.solid);
      placeObject = undefined;
    } else raycastClick(event);
  } else {
    mouse.x = event.clientX;
    mouse.y = event.clientY;
    mouseDown = true;
  }
}

function raycastClick(event) {
  mouse.x =  ( event.clientX / renderer.domElement.clientWidth ) * 2 - 1;
  mouse.y = -( event.clientY / renderer.domElement.clientHeight ) * 2 + 1;
  raycaster.setFromCamera( mouse, camera );
  var intersects = raycaster.intersectObjects( objects );
  if ( intersects.length > 0 ) {
    var tmp = intersects[0].point.clone();
    tmp.y = player.pos.position.y;
    if ("behavior" in intersects[0].object) {
      if (tmp.distanceTo(player.pos.position) < stats.player.attackRange) attack(intersects[0].object)
    } else if (tmp.distanceTo(player.pos.position) < 8) harvest(intersects[0].object); 
    else msg = {text:"Too Far",expire:(new Date()).getTime()+1000,size:60};
  } 
}

function getHRay(x,z){
  var hcaster = new THREE.Raycaster();
  hcaster.set( new THREE.Vector3(x,100,z), new THREE.Vector3(0,-1,0) );
  var intersects = hcaster.intersectObjects( [land] );
  if ( intersects.length > 0 ) return intersects[0].point.y;
  return 0;
}
  
function movePlayer() {
  action.walk.setEffectiveWeight( 1 );
  action.walk.paused=false;
  if (backpack.twighut && !backpack.cottage && player.pos.position.distanceTo(twighut.position) < 8) {
    player.pos.position.y = twighut.position.y + 1.8;
  } else if (backpack.cottage && player.pos.position.distanceTo(cottage.position) < 14) {
    player.pos.position.y = cottage.position.y + 1.8;
  } else
    player.pos.position.y = getHRay(player.pos.position.x,player.pos.position.z);
  checkCameraHeight();
}

function harvest(mesh) {
  var text = "";
  var type = mesh.material.name;
  if (type === undefined) type = mesh.material[0].name;
  switch (type) {
    case "sticks": backpack.sticks += 3; removeMesh(mesh); break;
    case "stone": backpack.stones += 1; removeMesh(mesh); break;
    case "coconut": player.hunger += 4; 
                    player.health += 10;
                    removeMesh(mesh); 
                    mesh.parent.remove(mesh);
                    text = "You ate a coconut!"; break;
    case "bush": backpack.rope += 1;
                 placeObjects(1, bush, 20, 80, 1);
                 removeMesh(mesh); break;
    case "pineTree": 
    case "palmTree": if (backpack.axe) {
                       if (!("health" in mesh))
                          mesh.maxHealth = mesh.health = 50;
                       mesh.health -= 10;
                       if (mesh.health < 1) {
                         backpack.boards += 1; 
                         removeMesh(mesh);
                       }
                       mesh.scale.multiplyScalar(.9);
                       equip(axe);
                     } else text = "You must have an axe to collect a tree."; 
                     break;
    case "twighut":
    case "cottage":
    case "leanto": if (Math.abs(Math.atan2(sun.position.x, sun.position.y)) > 1.6) {
                     sun.position.set(-100,-3,0)
                     sun.intensity = 0;
                     ambient.intensity = .2;
                     player.sleeping = true;
                     player.pos.position.copy(mesh.position);
                     player.mesh.rotation.x += Math.PI/2;
                     player.pos.position.y += 2;
                     text = "You slept through the chilly night.";
                   } else
                     text = "You can only sleep at night time.";
                     break; 
    case "starfish":
    case "shell":
    case "flower": removeMesh(mesh); break;
    case "campfire": if (backpack.food > 0) {
                       backpack.food -= 1;
                       player.hunger += 30;
                     text = "You cooked some food and ate it.";
                     } else text = "You must have food to use the campfire.";
                     break;
    case "boat": text = "You beat the game!";
                 player.mesh.position.y = 8.1;
                 boat.position.set(0,5.5,0);
                 player.pos.position.y = 0;
                 player.pos.add(boat);
                 stats.player.speed *= 2;
                 break;
    default: console.log(mesh);
  }
  if (player.hunger > 100) player.hunger = 100;
  if (player.health > 100) player.health = 100;
  if (text.length > 0) msg = {text:text, expire:(new Date()).getTime()+3000, size:50};
  buttonCheck();
  updateScore();
  updatePanel();
}

function attack(mesh) {
  var type = mesh.material.name;
  if (type === undefined) type = mesh.material[0].name;
  switch (type) {
    case "crab": if (!("health" in mesh))
                   mesh.maxHealth = mesh.health = stats[mesh.material.name].health;
                 mesh.health -= stats.player.attackDmg;
                 if (mesh.health < 1) {
                   removeMesh(mesh);
                   msg = {text:"You killed a crab!", expire:(new Date()).getTime()+3000, size:50};
                   backpack.food += 1;
                 }
                 updateTargetHealthBar(mesh);
                 break;
    case "shark": if (!("health" in mesh))
                   mesh.maxHealth = mesh.health = stats[mesh.material.name].health;
                 mesh.health -= stats.player.attackDmg;
                 if (mesh.health < 1) {
                   removeMesh(mesh);
                   msg = {text:"You killed a shark!", expire:(new Date()).getTime()+3000, size:50};
                   backpack.food += 2;
                   backpack.leather += 2;
                 }
                 updateTargetHealthBar(mesh);
                 break;
    case "boar": if (!("health" in mesh))
                   mesh.maxHealth = mesh.health = stats[mesh.material.name].health;
                 mesh.health -= stats.player.attackDmg;
                 if (mesh.health < 1) {
                   removeMesh(mesh);
                   msg = {text:"You killed a boar!", expire:(new Date()).getTime()+3000, size:50};
                   backpack.food += 1;
                   backpack.leather += 1;
                 }
                 updateTargetHealthBar(mesh);
                 break;
    default: console.log("Attacking unknown mesh");
  }
  if (backpack.bow) equip(bow);
  else if (backpack.spear) equip(spear);
  buttonCheck();
  updateScore();
  updatePanel();
}

hbcan = document.createElement('canvas');
hbctx = hbcan.getContext('2d');
hbcan.width = 64;
hbcan.height = 16;

function updateTargetHealthBar(mesh) {
  hbctx.fillStyle="red";
  hbctx.fillRect(0,0,64,16);
  hbctx.fillStyle="lime";
  hbctx.fillRect(0,0,mesh.health/mesh.maxHealth*64,16);
  var amap = new THREE.Texture(hbcan);
  amap.needsUpdate = true;
  if ("healthBar" in mesh) mesh.healthBar.material.map = amap;
  else {
    mesh.healthBar = new THREE.Sprite(new THREE.SpriteMaterial({map:amap}));
    mesh.healthBar.scale.set(4,.5,1);
    scene.add(mesh.healthBar);
    mesh.add(mesh.healthBar);
    mesh.healthBar.position.set(0,5,0);
  }
}

function removeMesh(mesh) {
  var i,j;
  //Remove solid points
  if (mesh.children.length > 0) {
    for (i=0, len=mesh.children.length; i<len; i++) {
      for (j=solids.length-1; j >= 0; j--) {
        if (solids[j].uuid == mesh.children[i].uuid) {solids.splice(j,1); j=-1;}
      }
    }
  }

  //Remove from objects array (Used to detect collusions)
  for (i=0; i<objects.length; i++) {
    if (objects[i].uuid == mesh.uuid) break;
  }
  objects.splice(i,1);
  //Remove from ai array (Used to process ai actions)
  if ("behavior" in mesh) {
    i=0;
    for (i=0; i<ai.length; i++) {
      if (ai[i].uuid == mesh.uuid) break; 
    }
    ai.splice(i,1);
  }
  //Remove from scene
  scene.remove(mesh);
}

function buttonCheck() {
  buttonAry[0] = (backpack.sticks > 9 && backpack.stones > 9)? true:false;//leanto
  buttonAry[1] = (backpack.leanto && backpack.sticks > 4 && backpack.stones > 0)? true:false;//axe
  buttonAry[2] = (backpack.leanto && backpack.sticks > 9 && backpack.boards > 9)? true:false;//twighut
  buttonAry[3] = (backpack.twighut && backpack.sticks > 4 && backpack.stones > 0)? true:false;//spear
  buttonAry[4] = (backpack.twighut && backpack.boards > 9 && backpack.stones > 9)? true:false;//cottage
  buttonAry[5] = (backpack.cottage && backpack.sticks > 4 && backpack.rope > 2)? true:false;//bow
  buttonAry[6] = (backpack.cottage && backpack.leather > 3 && backpack.rope > 1)? true:false;//clothes
  buttonAry[7] = (backpack.leanto && backpack.sticks > 4 && backpack.stones > 4)? true:false;//campfire
  buttonAry[8] = (backpack.cottage && backpack.boards > 9 && backpack.rope > 4)? true:false;//boat
  buttonAry[9] = (backpack.twighut && backpack.rope > 0)? true:false;//bandage
}
  
var onKey = function (x,bool) {
  if      (x == 38 || x == 87) moveForward = bool;
  else if (x == 37 || x == 65) moveLeft = bool;
  else if (x == 40 || x == 83) moveBackward = bool;
  else if (x == 39 || x == 68) moveRight = bool;
  else if (x == 16) speed = bool; 
}
