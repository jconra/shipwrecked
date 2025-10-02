
function setupScene() {

  width  = window.innerWidth;
  height = window.innerHeight;
  clock  = new THREE.Clock();
  raycaster = new THREE.Raycaster();

  // renderer
  renderer = new THREE.WebGLRenderer({antialias: true});
  renderer.setSize(width, height-170);
  renderer.shadowMap.enabled = useShadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.appendChild(renderer.domElement);

  // camera
  camera = new THREE.PerspectiveCamera(40, width / (height-100), 1, 10000);
  camera.rotation.x = -.6;
  camera.rotation.order = 'YXZ';

  // scene
  scene = new THREE.Scene();
  
  // Let there be light
  ambient = new THREE.AmbientLight( 0xffffff, 0.326 ); 
  scene.add( ambient );

  // Create the sun
  sun = new THREE.DirectionalLight( 0xffffff, 1.4, 100);
  sun.position.set( -1281, 426, 0 )
  sun.castShadow = useShadows;
  scene.add( sun );
  sun.shadow.mapSize.width = 2048;
  sun.shadow.mapSize.height = 2048;
  sun.shadow.camera.near = 950;
  sun.shadow.camera.far = 1750;
  sun.shadow.darkness = 0.2;
  
  sun.shadow.camera.left = -200;
  sun.shadow.camera.right = 200;
  sun.shadow.camera.top = 200;
  sun.shadow.camera.bottom = -200; 
 
  var sunImg = new THREE.TextureLoader().load( "/images/sun.png" );
  var sunMaterial = new THREE.SpriteMaterial( { map: sunImg, color: 0xffffff } );
  sunSprite = new THREE.Sprite( sunMaterial );
  sunSprite.position.set(0,1400,0);
  sunSprite.scale.set(250,250,250);
  scene.add( sunSprite );


  // skydome
  var skyGeometry = new THREE.SphereGeometry(1500, 60, 40);  
  var skyTexture = new THREE.TextureLoader().load('/textures/sky.jpg');
  var skyMaterial = new THREE.MeshBasicMaterial( { map: skyTexture, side: THREE.BackSide} );
  skydome = new THREE.Mesh(skyGeometry, skyMaterial);  
  skydome.scale.set(-1, 1, 1);  
  skydome.rotation.order = 'XZY';  
  skydome.renderOrder = 1000.0;  
  scene.add(skydome);


  //This is the Top water layer, it consists of 8 seperate meshes that are non-moving
  //and only have 2 faces. The center is the wave mesh that is loaded later. 
  var waterTexture = new THREE.TextureLoader().load('/textures/water.jpg');
  waterTexture.wrapS = waterTexture.wrapT = THREE.RepeatWrapping;
  waterTexture.repeat.set( 40, 40 );
  var waterMaterial = new THREE.MeshPhongMaterial( { map: waterTexture, transparent: true, opacity: 0.8} );
  waterGeometry = new THREE.PlaneGeometry(1000, 1000, 1, 1);
  var water = new THREE.Mesh(waterGeometry, waterMaterial);
  water.rotation.x = -Math.PI / 2;
  for (var i=-1; i<2; i++) {
    for (var j=-1; j<2; j++) {
      if (i == 0 && j == 0) continue;
      var waterClone = water.clone();
      waterClone.position.set(1000*i,5,1000*j);
      scene.add(waterClone);    
    }
  }
  
  //Set up the underwater layer. It isn't see-through and is non-moving.
  waterGeometry = new THREE.PlaneGeometry(3000, 3000, 1, 1);
  var bufferGeometry = new THREE.BufferGeometry().fromGeometry(waterGeometry);
  var underWater = new THREE.Mesh(bufferGeometry, waterMaterial);
  var waterTexture2 = new THREE.TextureLoader().load('/textures/water2.jpg');
  waterTexture2.wrapS = waterTexture2.wrapT = THREE.RepeatWrapping;
  waterTexture2.repeat.set( 10, 10 );
  underWater.material = new THREE.MeshLambertMaterial( { map: waterTexture2} );
  underWater.position.y = 0.3;
  underWater.rotation.x = -Math.PI/2;
  scene.add(underWater);
  
  //This is the wave mesh. It gets loaded here but gets modified in moveWave();
  waveGeometry = new THREE.PlaneGeometry(1000, 1000, size, size);
  var wave = new THREE.Mesh(waveGeometry, waterMaterial);
  wave.rotation.x = -Math.PI / 2;
  wave.position.y = 5;
  scene.add(wave);

  //This function is in the terrain.js file because it is an entire process
  land = makeLand(seed);
  land.castShadow = useShadows;
  land.receiveShadow = useShadows;
  scene.add(land);

  //This loads the player model and sets up its animations
  loader.load( '/models/figure.json', function( geometry, materials ) {
    geometry.computeVertexNormals();
    materials[0].skinning = true;
    player.pos = new THREE.Object3D();
    player.mesh = new THREE.SkinnedMesh(geometry, materials[0] );
    player.pos.add(player.mesh);
    mixer  = new THREE.AnimationMixer( player.mesh );
    action.walk  = mixer.clipAction( geometry.animations[ 0 ] );
    action.walk.setEffectiveWeight( 1 );
    action.walk.play();
    action.walk.paused=true;
    action.timeScale = 2;
    scene.add( player.pos);
    player.head = new THREE.Object3D();
    player.head.rotation.order = 'YXZ';
    player.head.position.set(0,10,0);
    player.head.rotateY(Math.PI);
    player.pos.add(player.head);
    player.mesh.castShadow = useShadows;
    //player.mesh.receiveShadow = useShadows;
    player.back = player.mesh.children[0].children[0].children[0];
    player.hand = player.back.children[2].children[0].children[0].children[0];
    sun.target = player.mesh;
    player.leatherTexture = new THREE.TextureLoader().load("/textures/leather.png");
    loaded("player");
  } );
  
  //This loads the ship model and places it
  loader.load( '/models/ship.json', function( geometry, materials ) {
    ship = new THREE.Mesh(geometry, materials[0] );
    geometry.computeVertexNormals();
    ship.scale.set( 8, 8, 8 );
    ship.rotation.x = - Math.PI /2;
    scene.add( ship );
    loaded("ship");
  } );
  
  //This loads the shark model and places it
  loader.load( '/models/shark.json', function( geometry, materials ) {
    shark = new THREE.Mesh(geometry, materials[0] );
    geometry.computeVertexNormals();
    shark.scale.set( 3, 3, 3 );
    loaded("shark");
  } );
  
  //This loads the crab model
  loader.load( '/models/crab.json', function( geometry, materials ) {
    crab = new THREE.SkinnedMesh(geometry, materials[0] );
    geometry.computeVertexNormals();
    crab.ai = true; 
  } );
 
  //This loads the boar model
  loader.load( '/models/boar.json', function( geometry, materials ) {
    boar = new THREE.SkinnedMesh(geometry, materials[0] );
    geometry.computeVertexNormals();
    boar.ai = true; 
  } );
 
  //This creates the stone model and calls placeObjects to place them.
  var geometry = new THREE.SphereGeometry( 2, 6, 6 );
  stoneTexture = new THREE.TextureLoader().load('/textures/rock.jpg');
  var material = new THREE.MeshLambertMaterial( {color: 0xaaaaaa, map: stoneTexture, name: "stone"} );
  stone = new THREE.Mesh( geometry, material );
  
  //This creates the bush model
  loader.load( '/models/bush.json', function( geometry, materials ) {
    materials[0].side = THREE.DoubleSide;
    bush = new THREE.Mesh(geometry, materials);
    } );
  
  
  //This loads the Pine Tree Model and calls placeObjects to place them. 
  loader.load( '/models/pine.json', function( geometry, materials ) {
    var alphaMap = new THREE.TextureLoader().load('/textures/pineAlpha.png');
    materials[0].alphaTest = 0.5;
    materials[0].alphaMap = alphaMap;
    geometry.computeVertexNormals();
    pineTree = new THREE.Mesh(geometry, materials[0]);
    pineTree.solid = [[-1,-1],[1,-1],[-1,1],[1,1]];
    } );
  
  //This loads the Palm Tree Model 
  loader.load( '/models/palm.json', function( geometry, materials ) {
    geometry.computeVertexNormals();
    palmTree = new THREE.Mesh(geometry, materials[0]);
    palmTree.solid = [[0,0]];
    } );

  //This loads the Grass Model 
  loader.load( '/models/grassblade.json', function( geometry, materials ) {
    grass = new THREE.Mesh(geometry, materials[0]);
    } );

  //This loads the Sticks Model 
  loader.load( '/models/sticks.json', function( geometry, materials ) {
    sticks = new THREE.Mesh(geometry, materials[0]);
  });
 
  loader.load( '/models/flower.json', function( geometry, materials ) {
    var colors = [new THREE.Color(1,0,0), new THREE.Color(1,1,0), new THREE.Color(1,0,1), new THREE.Color(1,0.5,0), new THREE.Color(1,1,1)];
    geometry.computeVertexNormals();
    for (var i=0; i<5; i++) {
      flowers[i] = new THREE.Mesh(geometry, [materials[0],  new THREE.MeshLambertMaterial( { color: colors[i], side: THREE.DoubleSide } )]);
    }
  });
  
  loader.load( '/models/starfish.json', function( geometry, materials ) {
    geometry.computeVertexNormals();
    starfish = new THREE.Mesh(geometry, materials[0]);
  });
  
  loader.load( '/models/shell.json', function( geometry, materials ) {
    geometry.computeVertexNormals();
    shell = new THREE.Mesh(geometry, materials[0]);
  });
  
  loader.load( '/models/axe.json', function ( geometry, materials ) {
    geometry.computeVertexNormals();
    axe = new THREE.Mesh( geometry, materials );
  });
  
  loader.load( '/models/spear.json', function ( geometry, materials ) {
    geometry.computeVertexNormals();
    spear = new THREE.Mesh( geometry, materials );
  });
  
  loader.load( '/models/bow.json', function ( geometry, materials ) {
    geometry.computeVertexNormals();
    bow = new THREE.Mesh( geometry, materials );
  });

  loader.load( '/models/leanto.json', function ( geometry, materials ) {
    geometry.computeVertexNormals();
    leanto = new THREE.Mesh( geometry, materials[0] );
    leanto.scale.set(3,3,3);
    leanto.solid = [[.5,0],[-.5,0]];
  });

  loader.load( '/models/twighut.json', function ( geometry, materials ) {
    geometry.computeVertexNormals();
    twighut = new THREE.Mesh( geometry, materials[0] );
    twighut.scale.set(4,4,4);
    twighut.solid = [[-1.75,-0.875],[-1.75,-1.75],[-0.875,-1.75],[0,-1.75],[0.875,-1.75],[1.75,-1.75],[1.75,-0.875],[1.75,0.875],[1.75,1.75],[0.875,1.75],[0,1.75],[-0.875,1.75],[-1.75,1.75],[-1.75,0.875],[-1.75,0]];
  });

  loader.load( '/models/cottage.json', function ( geometry, materials ) { 
    geometry.computeVertexNormals();
    cottage = new THREE.Mesh( geometry, materials[0] );
    cottage.scale.set(2,2,2);
    cottage.solid = [[-6.5,-2],[-6.5,-3.5],[-6.5,-5],[-6.5,-6.5],[-5,-6.5],[-3.5,-6.5],[-2,-6.5],[-0.5,-6.5],[0.5,-6.5],[2,-6.5],[3.5,-6.5],[5,-6.5],[6.5,-6.5],[6.5,-5],[6.5,-3.5],[6.5,-2],[6.5,-0.5],[6.5,0.5],[6.5,2],[6.5,3.5],[6.5,5],[6.5,6.5],[5,6.5],[3.5,6.5],[2,6.5],[0.5,6.5],[-0.5,6.5],[-2,6.5],[-3.5,6.5],[-5,6.5],[-6.5,6.5],[-6.5,5],[-6.5,3.5],[-6.5,5],[-5,4.5],[-3.5,4.5],[-2,4.5],[3,3.5],[1.75,-0.5],[1.75,-2.25],[1.75,-4],[3.75,-0.5],[3.75,-2.25],[3.75,-4]];
  });

  loader.load( '/models/campfire.json', function ( geometry, materials ) {
		campfire = new THREE.Object3D();
    campfire.material = {name:"campfire"};
    VolumetricFire.texturePath = "/textures/";
		campfire.flames = new VolumetricFire(2,4,2,0.5,camera);
		campfire.flames.mesh.position.y += 3;
    campfire.light = new THREE.PointLight( 0xffff00, 1, 10,1);
    campfire.light.position.y += 3;
    geometry.computeVertexNormals();
    campfire.pit = new THREE.Mesh( geometry, materials);
    campfire.add(campfire.flames.mesh);
    campfire.add(campfire.light);
    campfire.add(campfire.pit);
	});

  loader.load( '/models/boat.json', function ( geometry, materials ) {
    geometry.computeVertexNormals();
    boat = new THREE.Mesh( geometry, materials[0] );
    boat.scale.set(1.5,1.5,1.5);
  });

  renderer.render(scene, camera);
}

//This function will place items where they need to be on the character model
function equip(model) {
  if (model == player.hand.children[0]) return;
  model.rotation.set(0,0,0.4);
  model.position.set(0,-0.1,-0.4);
  if (player.hand.children.length > 0) {
    if (player.back.children.length > 3) {
      player.back.remove(player.back.children[3]);
    }
      var model2 = player.hand.children[0];
    model2.rotation.set(0,-2.2,0);
    model2.position.set(-1.2,0.7,0.5);
    player.back.add(model2);
  }
  player.hand.add(model);
}

//This function places all the objects on the map once they are loaded. This first part has a lot of
//nested setTimeout() functions so that the loading screen can be updated and not look stuck. The
//setTimeout is nessessary so that the browser gets control back and is able to draw the progress bar
function positionObjects() {
  placeObjects(100, stone, 16, 50, 1); loaded("stone");
  setTimeout(function () {placeObjects(200, pineTree, 16, 50, 1); loaded("pineTree");
  setTimeout(function () {placeObjects(50, palmTree, 8, 16, 5); loaded("palmTree");
  setTimeout(function () {placeCoconuts(20,50); loaded("coconuts");
  setTimeout(function () {placeGrass(50,30); loaded("grass");
  setTimeout(function () {for (var i=0; i<5; i++) {placeObjects(20, flowers[i], 12, 64, 1)}; loaded("flowers");
  setTimeout(function () {placeObjects(10, bush, 20, 80, 1); loaded("bushes");
  setTimeout(function () {placeObjects(50, sticks, 12, 64, 1); loaded("sticks");
  setTimeout(function () {placeObjects(20, starfish, 3, 8, 0.5); loaded("starfish");
  setTimeout(function () {placeObjects(20, shell, 3, 8, 0.3);loaded("shells");
  setTimeout(function () {placeObjects(10, crab, stats.crab.minElv, stats.crab.maxElv, 1); loaded("crabs");
  setTimeout(function () {placeObjects(5, boar, stats.boar.minElv, stats.boar.maxElv, 1); loaded("boars");
  },0) },0) },0) },0) },0) },0) },0) },0) },0) },0) },0);
  spot = findLandingSpot();
  player.pos.position.set(spot.x,getHRay(spot.x,spot.z),spot.z);
  ship.position.set(spot.x,5,spot.z+120); 
  camera.position.set(0,20,35);
  player.head.add(camera);
  var newShark = shark.clone();
  newShark.behavior = {name:"circle",radius:45,center:ship.position.clone(),speed:0.01};
  newShark.behavior.center.y = 3.2;
  newShark.rotateY(-Math.PI/2);
  scene.add(newShark);
  objects.push(newShark);
  ai.push(newShark);
}

function findLandingSpot() {
  var h = Math.floor(size/2);
  for (var i=0; i<size; i++) {
    for (var j=-5; j<5; j++) {
      if (heightmap[h+j][size-i] > .05) {
        var x = -500+(1000/size)*(h+j);
        var z = -500+(1000/size)*(size-i);
        return({x:x,z:z});
      }
    }
  }
}

function placeCoconuts(count,trees) {
  var nut = new THREE.Mesh(new THREE.SphereGeometry(0.2,6,6), new THREE.MeshLambertMaterial({color:0x332211}));
  nut.material.name = "coconut";
  for (var i=0; i<count; i++) {
    var tree = scene.children[scene.children.length-rn(1,trees)];
    if (tree.material.name != "palmTree") console.log("Problem attaching Coconuts!");
    var coco = nut.clone();
    coco.position.set(rn(-10,10)/30,2.9,rn(-10,10)/30);
    tree.add(coco); 
    objects.push(coco);
  }
}

//PlaceGrass is very similar to placeObjects, the main difference is that placeGrass will
//group the objects into an area with a concentrated center. This results in grass patches
function placeGrass(count,numPerGroup) {
  var radius, angle, newModel, x, y, z, r, h, xx, zz;
  while (count > 0) {
    x = rn(0,size-1);
    z = rn(0,size-1);
    r = rn(50,100)/100;
    h = heightmap[x][z]; 
    if (h < 0.1 || h > 0.6) continue;
    count--;
    for (var i=0; i<numPerGroup; i++) {
      newModel = grass.clone();
      radius = (5/(Math.random()*4.5+.5)-1)*4;
      angle = Math.random()*Math.PI*2;
      xx = x*(1000/size)-500 + Math.sin(angle)*radius;
      zz = z*(1000/size)-500 + Math.cos(angle)*radius;
      newModel.rotateY(Math.PI*Math.random());
      y = getHRay(xx,zz);
      newModel.position.set(xx,y,zz);
      newModel.scale.set(r, r, r);
      newModel.castShadow = useShadows;
      scene.add(newModel);
    }
  }
}

//PlaceObjects Places objects like trees, rocks, and sticks around the map
//Simply pass it the amount to drop, the mesh, and the elevation range
function placeObjects(count, model, minElev, maxElev, scale){
  //var start = (new Date()).getTime(); 
  while (count > 0) {
    var x = rn(0,size-1);
    var z = rn(0,size-1);
    var r = rn(0,100)/100;
    var h = heightmap[x][z]*80;
    if (h < minElev || h > maxElev) {
      continue;
    }
    var newModel = model.clone();
    x = x*(1000/size)-500+rn(-5,5);
    z = z*(1000/size)-500+rn(-5,5);
    newModel.rotateY(Math.PI*Math.random());
    var y = getHRay(x,z);
    newModel.position.set(x,y,z);
    newModel.scale.set(r+scale, r+scale, r+scale);
    newModel.castShadow = useShadows;
    scene.add(newModel);
    objects.push(newModel);
    if (model.ai) { ai.push(newModel); setupAnimation(newModel); newModel.behavior = undefined;}
    count--;
    if ("solid" in model) addSolids(newModel, model.solid);
  }
  //console.log("Time to place "+model.material.name+" : "+((new Date()).getTime() - start));
}

//This function adds the points that represet solid objects
function addSolids(mesh, pts) {
  for (var i=0, len=pts.length; i<len; i++) {
    var newSolid = new THREE.Object3D();
    newSolid.position.set(pts[i][0],0,pts[i][1]);
    mesh.add(newSolid);
    solids.push(newSolid);
    
    //if (angle != 0) {
    //  var d = Math.sqrt(Math.pow(positions[i][0],2)+Math.pow(positions[i][1],2));
    //  var a = Math.atan2(positions[i][0],positions[i][1]);
    //  solids.push(new THREE.Vector2(x+Math.sin(a+angle)*d, z+Math.cos(a+angle)*d));
    //} else
    //  solids.push(new THREE.Vector2(x+positions[i][0],z+positions[i][1]));
  }
}

//This is just for the developer to use. It shows where solid objects are with spheres
function showSolids() {
	var p, geometry, material, sphere;
  for (var i=0, len=solids.length; i<len; i++) {
		geometry = new THREE.SphereGeometry( 2, 8, 8 );
		material = new THREE.MeshBasicMaterial( {color: 0xff0000} );
		sphere = new THREE.Mesh( geometry, material );
		p = (new THREE.Vector3).setFromMatrixPosition(solids[i].matrixWorld);
    sphere.position.set(p.x,p.y,p.z);
		scene.add( sphere );
	}
}

function setupAnimation(model) {
  model.material.skinning = true;
  model.mixer = new THREE.AnimationMixer( model );
  model.action = {};
  model.action.walk = model.mixer.clipAction( model.geometry.animations[0]);
  model.action.walk.setEffectiveWeight(0);
  model.action.walk.play();
  //model.action.walk.paused=true;
}

function randomString(seed,len){
  var master = rnseed(seed), index = 0;
  while (master.length < len) master += rnseed(master.substring(index,index+=5));
  return master;
}
  
function rnseed(seed){
  var x = Math.sin(seed++) * 10000;
  return (x - Math.floor(x)).toString().substring(2);
}
  
function distance(x1,y1,x2,y2){
  var xdist = x1-x2, ydist = y1-y2;
  return Math.sqrt(xdist*xdist+ydist*ydist);
}

function rn(min,max){return Math.floor( Math.random()*((max+1)-min)+min);}
