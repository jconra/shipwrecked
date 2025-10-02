// Generates the terrain
function mapgen(seed) {
  //build empty Array
  var heightmap = [];
  for (var i=0; i<size; i++){
    heightmap.push([]);
    for (var j=0; j<size; j++){
      heightmap[i].push(0);
    }
  }
  var hills = 200
  raiseHills(heightmap,seed,hills);
  bumpMiddle(heightmap);
  normalize(heightmap);
  return heightmap;
}


  // Raises the elevation
function raiseHills(heightmap,seed,len){
  var rs = randomString(seed,len*6);
  i = 0;
  for (var j=0; j<len; j++){
    var x = Math.floor(rs.substring(i,i+=2)/100*(size*.8)+size*.1);
    var y = Math.floor(rs.substring(i,i+=2)/100*(size*.8)+size*.1);
    var r = Math.floor(rs.substring(i,i+=2)/100*10+5);
    for (var a=x-r; a<x+r; a++){
      if (a < 0 || a >= heightmap.length) continue;
      for (var b=y-r; b<y+r; b++){
        if (b < 0 || b >= heightmap[a].length) continue;
        var h = Math.pow(r,2) - (Math.pow((a-x),2)+Math.pow((b-y),2));
        if (h>0) heightmap[a][b] += h;
      }
    }
  }
}
  
function bumpMiddle(heightmap){
  for (var a=0; a<size; a++){
    for (var b=0; b<size; b++){
      var dist = distance(a,b,size/2,size/2);
      heightmap[a][b]+= (size/2-dist)*2;
    }
  }
}
    
function normalize(heightmap){
  // Finds the min/max elevation
  var max = 0, min = heightmap[0][0];
  for (var a=0; a<size; a++){
    for (var b=0; b<size; b++){
      var h = heightmap[a][b]
      if (h>max) max = h;
      if (h<min) min = h;
    }
  }
  // Normalizes the elevations (between values of 0 and 1.
  max -= min;
  for (var a=0; a<size; a++){
    for (var b=0; b<size; b++){
      heightmap[a][b] = Math.floor(Math.pow(((heightmap[a][b]-min)/max),3)*1000)/1000;
    }
  }
}

function makeLand(seed) {

  heightmap = mapgen(seed);
  wavemap = locateShore();

  // land
  var landGeometry = new THREE.PlaneGeometry(1000, 1000, size-1, size-1);

  var canvas = document.createElement('canvas');
  canvas.width = size*2;
  canvas.height = size*2;
  var ctx = canvas.getContext('2d');

  // Apply a heightmap to the vertices
  heightmap = mapgen(seed);
  //drawMap(heightmap);
  var r,g,b,a;
  for (var i = 0; i <= size-1; i++) {
    for (var j = 0; j <= size-1; j++) {
      var h = heightmap[size-i-1][j];
      landGeometry.vertices[i*size+j].z = h*80;
      a = (h < .08)? (h<.07)? 1:.5:0.1;
      r = (h < .14)? (h<.13)? 1:.5:0;
      g = (h > .12)? (h<.7)? 1:0:0;
      b = (h > .6)? 1:0;
      
      ctx.fillStyle="rgba("+Math.floor(r*255)+","+Math.floor(g*255)+","+Math.floor(b*255)+","+a+")";
      ctx.fillRect(j*2,(i-1)*2,2,2);
    }
  }
  //canvas.width = 128;
  //canvas.height = 128;
  
  terrainUniforms = {
    tAlphaMap: { type: "t", value: new THREE.Texture(canvas) },
    tSplat1: { type: "t", value: null},
    tSplat2: { type: "t", value: null},
    tSplat3: { type: "t", value: null},
    tSplat4: { type: "t", value: null},
    uSplat1Repeat: { type: "v2", value: new THREE.Vector2(40.0, 40.0) },
    uSplat2Repeat: { type: "v2", value: new THREE.Vector2(40.0, 40.0) },
    uSplat3Repeat: { type: "v2", value: new THREE.Vector2(40.0, 40.0) },
    uSplat4Repeat: { type: "v2", value: new THREE.Vector2(40.0, 40.0) },
    diffuse: { value: new THREE.Color(0xeeeeee) },
    opacity: { value: 1.0 },
    emissive: { value: new THREE.Color(0x000000) },
    };

	terrainUniforms = THREE.UniformsUtils.merge([
		terrainUniforms,
		THREE.UniformsLib["common"],
		THREE.UniformsLib["aomap"],
		THREE.UniformsLib["lightmap"],
		THREE.UniformsLib["emissivemap"],
		THREE.UniformsLib["bumpmap"],
		THREE.UniformsLib["normalmap"],
		THREE.UniformsLib["displacementmap"],
		THREE.UniformsLib["gradientmap"],
		THREE.UniformsLib["fog"], 
    THREE.UniformsLib[ "lights" ],
	  THREE.UniformsLib[ "shadowmap" ]
  ]);

	var texture1 = new THREE.TextureLoader().load("/textures/sand.jpg"); 
	var texture2 = new THREE.TextureLoader().load("/textures/grass.jpg"); 
  var texture3 = new THREE.TextureLoader().load("/textures/rock.jpg");
  var texture4 = new THREE.TextureLoader().load("/textures/darkSand.jpg") 
	
  terrainUniforms.tAlphaMap.value.needsUpdate = true;
  texture1.wrapS = texture1.wrapT = THREE.RepeatWrapping;
  texture2.wrapS = texture2.wrapT = THREE.RepeatWrapping;
  texture3.wrapS = texture3.wrapT = THREE.RepeatWrapping;
  texture4.wrapS = texture4.wrapT = THREE.RepeatWrapping;

	terrainUniforms.tSplat1.value = texture1;
	terrainUniforms.tSplat2.value = texture2;
	terrainUniforms.tSplat3.value = texture3;
	terrainUniforms.tSplat4.value = texture4;

  landMaterial = new THREE.ShaderMaterial( {
    uniforms: terrainUniforms,
    vertexShader: [
      "uniform vec2 uSplat1Repeat;",
      "uniform vec2 uSplat2Repeat;",
      "uniform vec2 uSplat3Repeat;",
      "uniform vec2 uSplat4Repeat;",
      "varying vec3 vViewPosition;",
      "varying vec2 vUvSplat1;",
      "varying vec2 vUvSplat2;",
      "varying vec2 vUvSplat3;",
      "varying vec2 vUvSplat4;",
      "varying vec2 vUv;",
      
      "varying vec3 vLightFront;",
      THREE.ShaderChunk.common,
      THREE.ShaderChunk.uv_pars_vertex,
      THREE.ShaderChunk.uv2_pars_vertex,
      THREE.ShaderChunk.envmap_pars_vertex,
      THREE.ShaderChunk.bsdfs,
      THREE.ShaderChunk.lights_pars_begin,
      THREE.ShaderChunk.lights_pars_maps,
      THREE.ShaderChunk.color_pars_vertex,
      THREE.ShaderChunk.fog_pars_vertex,
      THREE.ShaderChunk.morphtarget_pars_vertex,
      THREE.ShaderChunk.skinning_pars_vertex,
      THREE.ShaderChunk.shadowmap_pars_vertex,
      THREE.ShaderChunk.logdepthbuf_pars_vertex,
      THREE.ShaderChunk.clipping_planes_pars_vertex,
      "void main() {",
      THREE.ShaderChunk.uv_vertex,
      THREE.ShaderChunk.uv2_vertex,
      THREE.ShaderChunk.color_vertex,
      THREE.ShaderChunk.beginnormal_vertex,
      THREE.ShaderChunk.morphnormal_vertex,
      THREE.ShaderChunk.skinbase_vertex,
      THREE.ShaderChunk.skinnormal_vertex,
      THREE.ShaderChunk.defaultnormal_vertex,
      THREE.ShaderChunk.begin_vertex,
      THREE.ShaderChunk.morphtarget_vertex,
      THREE.ShaderChunk.skinning_vertex,
      THREE.ShaderChunk.project_vertex,
      THREE.ShaderChunk.logdepthbuf_vertex,
      THREE.ShaderChunk.clipping_planes_vertex,
      THREE.ShaderChunk.worldpos_vertex,
      THREE.ShaderChunk.envmap_vertex,
      THREE.ShaderChunk.lights_lambert_vertex,
      THREE.ShaderChunk.shadowmap_vertex,
      THREE.ShaderChunk.fog_vertex,
      "    vUv = uv;",
      "    vUvSplat1 = uv * uSplat1Repeat;",
      "    vUvSplat2 = uv * uSplat2Repeat;",
      "    vUvSplat3 = uv * uSplat3Repeat;",
      "    vUvSplat4 = uv * uSplat4Repeat;",
      "}"].join("\n"),

    fragmentShader: [
      "uniform vec3 diffuse;",
      "uniform vec3 emissive;",
      "uniform float opacity;",
      
      "uniform sampler2D tAlphaMap;",
      "uniform sampler2D tSplat1, tSplat2, tSplat3, tSplat4;",
      "uniform sampler2D tNormal;",
      
      "uniform float time;",
      "uniform vec2 uOffset;",
      "varying vec2 vUv;",
      "varying vec2 vUvSplat1;",
      "varying vec2 vUvSplat2;",
      "varying vec2 vUvSplat3;",
      "varying vec2 vUvSplat4;",
      
      "varying vec3 vLightFront;",
      THREE.ShaderChunk.common, 
      THREE.ShaderChunk.packing, 
      THREE.ShaderChunk.dithering_pars_fragment, 
      THREE.ShaderChunk.color_pars_fragment,
      THREE.ShaderChunk.uv_pars_fragment,
      THREE.ShaderChunk.uv2_pars_fragment,
      THREE.ShaderChunk.map_pars_fragment,
      THREE.ShaderChunk.alphamap_pars_fragment,
      THREE.ShaderChunk.aomap_pars_fragment,
      THREE.ShaderChunk.lightmap_pars_fragment,
      THREE.ShaderChunk.emissivemap_pars_fragment, 
      THREE.ShaderChunk.envmap_pars_fragment,
      THREE.ShaderChunk.bsdfs, 
      THREE.ShaderChunk.lights_pars_begin,
      THREE.ShaderChunk.lights_pars_maps,
      THREE.ShaderChunk.fog_pars_fragment, 
      THREE.ShaderChunk.shadowmap_pars_fragment,
      THREE.ShaderChunk.shadowmask_pars_fragment,
      THREE.ShaderChunk.specularmap_pars_fragment,
      THREE.ShaderChunk.logdepthbuf_pars_fragment,
      THREE.ShaderChunk.clipping_planes_pars_fragment,
      "void main() {",
      THREE.ShaderChunk.clipping_planes_fragment,
      //"    vec4 diffuseColor = vec4( diffuse, opacity );",
      "    ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );",
      "    vec3 totalEmissiveRadiance = emissive;",
      "    vec4 splat1 = texture2D(tSplat1, vUvSplat1);",
      "    vec4 splat2 = texture2D(tSplat2, vUvSplat2);",
      "    vec4 splat3 = texture2D(tSplat3, vUvSplat3);",
      "    vec4 splat4 = texture2D(tSplat4, vUvSplat4);",
      "    vec4 alphaMap = texture2D(tAlphaMap, vUv);",
      "    float sum;",
      "    sum = alphaMap.r + alphaMap.g + alphaMap.b + alphaMap.a;",
      "    vec4 diffuseColor = (splat1 * alphaMap.r + splat2 * alphaMap.g +",
      "            splat3 * alphaMap.b + splat4 * alphaMap.a)/sum;",  
      THREE.ShaderChunk.logdepthbuf_fragment,
      THREE.ShaderChunk.map_fragment,
      THREE.ShaderChunk.color_fragment,
      THREE.ShaderChunk.alphamap_fragment,
      THREE.ShaderChunk.alphatest_fragment,
      THREE.ShaderChunk.specularmap_fragment,
      THREE.ShaderChunk.emissivemap_fragment,
      "reflectedLight.indirectDiffuse = getAmbientLightIrradiance( ambientLightColor );",
      THREE.ShaderChunk.lightmap_fragment,
      "reflectedLight.indirectDiffuse *= BRDF_Diffuse_Lambert( diffuseColor.rgb );",
      "reflectedLight.directDiffuse = vLightFront;",
      "reflectedLight.directDiffuse *= BRDF_Diffuse_Lambert( diffuseColor.rgb ) * getShadowMask();",
      THREE.ShaderChunk.aomap_fragment,
      "vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;",
      THREE.ShaderChunk.envmap_fragment,
      "gl_FragColor = vec4( outgoingLight, diffuseColor.a );",
      THREE.ShaderChunk.tonemapping_fragment,
      THREE.ShaderChunk.encodings_fragment,
      THREE.ShaderChunk.fog_fragment,
      THREE.ShaderChunk.premultiplied_alpha_fragment,
      THREE.ShaderChunk.dithering_fragment,
      "}",
    ].join("\n"),
		lights:true
  });
  
  landGeometry.computeFaceNormals();
  landGeometry.computeVertexNormals();
  var landMesh = new THREE.Mesh(landGeometry, landMaterial);
  landMesh.rotation.x -= Math.PI/2;
  landMesh.rotation.z -= Math.PI/2;
  return landMesh;
}

function locateShore() {
  var map = [];
  for (var i=0; i<size; i++) {
    map.push([]);
    for (var j=0; j<size; j++) map[i].push(0);
  }
  for (var i=1; i<size-1; i++) {
    var top = bottom = right = left = true;
    for (var j=1; j<size-1; j++) {
      if (top) { 
        if (heightmap[i][j] < .08) map[i][j]=1;
        else top = false;
      }
      if (bottom) { 
        if (heightmap[i][size-j-1] < .08) map[i][size-j-1]=1;
        else bottom = false;
      }
      if (left) { 
        if (heightmap[j][i] < .08) map[j][i]=1;
        else left = false;
      }
      if (right) { 
        if (heightmap[size-j-1][i] < .08) map[size-j-1][i]=1;
        else right = false;
      }
    }
  }
  return map;
}
