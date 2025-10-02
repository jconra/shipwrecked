//This function is core to the game since it runs at 60 frames per second or
//as fast as possible. It is responsible for updating everything that is
//moving or changing
function animate(){
 
  //Process the player movement. This if statement executes if a key is pressed
  if (moveForward || moveBackward || moveLeft || moveRight) {
    processWalking();
    //If the player is sleeping then wake up
    if (player.sleeping) {
      player.sleeping = false;
      player.mesh.rotation.x -= Math.PI/2;
    }
  //If no keys are pressed then stop animating the character
  } else { action.walk.paused=true; action.walk.setEffectiveWeight( 0 ); }
  
  //This code updates the characters animations
  var delta = clock.getDelta();
  if ( mixer ) { mixer.update( delta ); }

  //If the character is bleeding then subtract damage
  if (player.bleed > 0) {player.health -= .005; player.bleed -= .005}
  else player.bleed = 0;
  
  //Call functions that are declared down below
  processAI(delta);
  oceanWaves();
  moveSun();

  //updateScore is a GUI panel function
  updateScore();
    
  //process hunger and damage
  if (player.hungerTick < (new Date()).getTime()) {
    if (temperature < 15 && !backpack.clothes) {
      if (backpack.campfire == false || campfire.position.distanceTo(player.pos.position > 15)) {
        player.health -= 1;
        if (Math.floor(count)%2 == 1)
        msg = {text:"You are too cold! Click on shelter to sleep",expire:(new Date()).getTime()+3000}; 
        else
        msg = {text:"Sleeping will instantly skip the night",expire:(new Date()).getTime()+3000}; 
      }  
    }
    if (player.hunger > 0) player.hunger -= (speed)? 2:1;
    else {
      player.health -= 1;
      if (Math.floor(count)%2 == 1) 
        msg = {text:"You are starving! Look for coconuts to eat!",expire:(new Date()).getTime()+3000};
        else
        msg = {text:"Make a campfire to fill your hunger!",expire:(new Date()).getTime()+3000};
    }
    if (player.health < 1) death();
    updatePanel();
    player.hungerTick = (new Date()).getTime()+5000;
  }

  //If a message is being displayed then display it
  if (msg.text.length > 0) message();
 
  //Campfire Animations
  campfire.flames.update( clock.getElapsedTime() );
  
  //This is the command that makes all the magic happen
  renderer.render(scene, camera);

  //If paused then animate will stop running
  if (!paused)
    requestAnimationFrame(function(){animate();});
}

//This function moves the character around when the keys
//are being pressed
function processWalking() {
  var angle, playerSpeed = stats.player.speed, x, z;
  if (speed) {
    playerSpeed = stats.player.speed * 2;
    action.walk.timeScale = 4;
  } else action.walk.timeScale = 2;

//Find out what key is being pressed and apply the right angle
  if (moveForward) {
    if (moveLeft) angle = Math.PI*3/4;
    else if (moveRight) angle = Math.PI/4;
    else angle = Math.PI/2;
  } else if (moveBackward) {
    if (moveLeft) angle = -Math.PI*3/4;
    else if (moveRight) angle = -Math.PI/4;
    else angle = -Math.PI/2;
  } else if (moveLeft) angle = Math.PI;
  else if (moveRight) angle = 0;
  
  //Figure out the position change that needs to be applied
  heading = player.head.rotation.y+angle+Math.PI/2;
  x = player.pos.position.x + Math.sin(heading)*playerSpeed;
  z = player.pos.position.z + Math.cos(heading)*playerSpeed;
  
  //This is true if the player is on the boat
  if (player.pos.children.length == 3) {
    //Keeps the boat from coming on land
    if (getHMap(x,z) > 6) return;
    if (player.pos.position.length() > 1400) win();
    player.pos.position.x = x;
    player.pos.position.z = z;
    boat.rotation.y = heading;
    player.mesh.rotation.y = heading;
  } else {
    //Normal movement
    if (checkCollision(x,z)) return;
    player.pos.position.x = x;
    player.pos.position.z = z;
    player.mesh.rotation.y = heading;
    
    //Turn on player animations
		action.walk.setEffectiveWeight( 1 );
		action.walk.paused=false;

		//Find the height the character should be at. If its in a shelter then
    //Use the floor, if its on land then call HRay to get the land height
		if (backpack.twighut && !backpack.cottage && player.pos.position.distanceTo(twighut.position) < 8) {
			player.pos.position.y = twighut.position.y + 1.8;
		} else if (backpack.cottage && player.pos.position.distanceTo(cottage.position) < 14) {
			player.pos.position.y = cottage.position.y + 1.8;
		} else
			player.pos.position.y = getHRay(player.pos.position.x,player.pos.position.z);
		
		//Make sure the camera doesn't go under the land
		checkCameraHeight(); 
	}
}

//Detect collisions by comparing every solid object with the player
function checkCollision(x,z) {
  var p = new THREE.Vector2(x,z);
  var q = new THREE.Vector3();
  for (var i=0, len=solids.length; i<len; i++) {
    q.setFromMatrixPosition(solids[i].matrixWorld);
    if (Math.sqrt(Math.pow(p.x-q.x,2)+Math.pow(p.y-q.z,2)) < 2) {
      p = player.pos.position;
      if (Math.sqrt(Math.pow(p.x-q.x,2)+Math.pow(p.z-q.z,2)) < 2) return false;
      return true;
    }
  }
  return false;
}

//Process all the AI movements. This function will process the ai animations, check
//for behaviors, or assign behaviors, and check to see if it should attack
function processAI(delta) {
  var dir = new THREE.Vector3;
  for (var i=0, len=ai.length; i<len; i++) {
    var s = stats[ai[i].material.name];
    if (ai[i].mixer) ai[i].mixer.update( delta );

    //Should it attack the player?
    if (ai[i].position.distanceTo(player.pos.position) < s.attackRadius) attackPlayer(ai[i],s);
    
    //If no behavior then get one
		else if (ai[i].behavior == undefined) ai[i].behavior = getBehavior(ai[i],s);  
    else {
      //Wait behavior for just waits for its time to expire
      if (ai[i].behavior.name == "wait") {
        if ((new Date()).getTime() > ai[i].behavior.expire)
          ai[i].behavior = undefined;
      
			//Walking behavior makes the AI go to a certain target
			} else if (ai[i].behavior.name == "walk") {
        if (ai[i].position.distanceTo(ai[i].behavior.target) < 1) {
          //Reached its walking goal
          ai[i].behavior = undefined;
          if (ai[i].action) ai[i].action.walk.setEffectiveWeight(0);
        } else {
          dir.subVectors(ai[i].behavior.target, ai[i].position);
          //If the AI chased a player it will need to reface its target and get height adjustments
          if (dir.length() > 10) {
            ai[i].lookAt(ai[i].behavior.target); 
            ai[i].position.y = getHRay(ai[i].position.x,ai[i].position.z);
          }
          ai[i].position.add(dir.normalize().multiplyScalar(s.walkSpeed));
        }
        //The Circle behavior is for the shark, it just circles around it's target
      } else if (ai[i].behavior.name == "circle") {
        var b = ai[i].behavior;
        if (b.center.distanceTo(ai[i].position) > (b.radius + 1))
          {ai[i].lookAt(b.center); ai[i].rotateY(-Math.PI/2);}
        var a = Math.atan2((b.center.x - ai[i].position.x),(b.center.z - ai[i].position.z))+Math.PI;
        ai[i].position.set(b.center.x + Math.sin(b.speed+a)*b.radius, 
                           b.center.y, 
                           b.center.z + Math.cos(b.speed+a)*b.radius);
        ai[i].rotateY(b.speed);
      }
    }
  }
}

//If the AI is attacking the player it basically follows the player and gives damage if in range
function attackPlayer(mesh,s) {
  if (mesh.action) mesh.action.walk.setEffectiveWeight(1);
  var dir = new THREE.Vector3;
  if (mesh.position.distanceTo(player.pos.position) <= 5) {
    player.health -= s.attackDmg;
    updatePanel();
    player.bleed += .05;
    if (player.health < 1) death();
  }
  var x = player.pos.position.x, z = player.pos.position.z, hs = 1000/(size*2);
  
	//This checks to make sure the shark doesn't go up on land
  if (mesh.material.name == "shark") {
    h = heightmap[Math.floor(((x+500)/1000)*size)][Math.floor(((z+500)/1000)*size)];
    if (h < s.minElv || h > s.maxElv) return
  }
  mesh.lookAt(player.pos.position);
  dir.subVectors(player.pos.position, mesh.position);
  if (dir.length() > 5) { 
    mesh.position.add(dir.normalize().multiplyScalar(s.attackSpeed));
    mesh.position.y = getHRay(mesh.position.x,mesh.position.z);
  }
}

//This function assigns either wait or walk behavior. Walk is pretty complicated since
//it must find a valid spot to walk to.
function getBehavior(mesh,s) {
  var n = Math.random(), x, y, z, h, xspot, zspot;
  if (n < 0.5) return {name:"wait",expire:(new Date()).getTime() + 1000};
  else {
    var target = new THREE.Vector3();
    var cnt = 0;
    while (target.length() == 0 && cnt < 100) {
      x = mesh.position.x + (20+count/5)*Math.random() - (10+count/10);
      z = mesh.position.z + (20+count/5)*Math.random() - (10+count/10);
      h = getHMap(x,z);      
      cnt += 1;
      if (cnt > 10) {
        console.log(mesh.material.name + " trouble finding spot. - "+mesh.uuid)
        console.log("Mesh Location : "+mesh.position.x+","+mesh.position.y+","+mesh.position.z);
        console.log("Latest target attempt x: "+(mesh.position.x-x)+", z: "+(mesh.position.z-z)+", h: "+h);
        console.log("Min: "+s.minElv+", Max: "+s.maxElv);
      }
      if (h >= s.minElv && h <= s.maxElv) target.set(x,getHRay(x,z),z);
    }
    mesh.lookAt(target);
    if (mesh.action) mesh.action.walk.setEffectiveWeight(1);
    return {name:"walk",target:target};
  }
}

//Process the ocean wave movement. There are over 10,000 points moving up and down
function oceanWaves() {
  count += .01;
  var a = 1.5, b = 1;
  for (var i=0; i< size; i++) {
    for (var j=0; j< size; j++) {
      if (wavemap[j][i] == 1) {
        var r = Math.sqrt(Math.pow((size/2)-i,2)+Math.pow((size/2)-j,2))/(size/2*1.41);
        r = (.5-Math.abs(r-.5))*2;
        waveGeometry.vertices[i*(size+1)+j].z = (a*Math.cos(Math.sqrt((Math.pow((size/2)-i,2)+Math.pow((size/2)-j,2))*1)+count))*r;
      }
    }
  }
  waveGeometry.verticesNeedUpdate = true;
}

//This function controls all the lighting as the sun moves around the world
function moveSun() {
  var sunSpeed = stats.sun.speed;
  sunAngle = Math.atan2(sun.position.x, sun.position.y);
  sunAngle += sunSpeed;
  if (sunAngle < 0){
  // The sun is rising
    if (sunAngle > -1.53) {
      // Sun is high in the sky
      ambient.intensity += sunSpeed/5;
    } else if (sunAngle > -1.6) {
      // Sunrise
      sun.intensity += sunSpeed*20;
      ambient.intensity += sunSpeed;
      temperature = 16;
    } else {
      // Nighttime
      sun.intensity = 0;
      ambient.intensity = .2;
    }
  } else {
  // The sun is falling
    if (sunAngle < 1.53) {
      // Sun is high in the sky
      ambient.intensity -= sunSpeed/5;
    } else if (sunAngle < 1.6) {
      // Sunset
      sun.intensity -= sunSpeed*20;
      ambient.intensity -= sunSpeed;
      temperature = 14;
    } else {
      //Nighttime
      sun.intensity = 0;
      ambient.intensity = .2;
    }
  }
  var light = (sun.intensity + ambient.intensity)/2;
  skydome.material.color.setRGB(light,light,light);
  sun.position.set(Math.sin(sunAngle)*1350,Math.cos(sunAngle)*1350,0);
  sunSprite.position.copy(sun.position);
}
