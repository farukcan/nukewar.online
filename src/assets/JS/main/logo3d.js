	// Animated 3D logo in the start panel (replaces images/icon.svg).
	// Mesh data: images/logo3d.json = [{name,color,emissive,pos[],idx[]}], Y-up, logo face towards +Y.
	// Plays an intro (fly-in + double spin) every time #start becomes visible, then idles with a
	// sway, floating rocket layers, flame flicker, glowing porthole and mouse-follow tilt.

	var LOGO_URL = "images/logo3d.json";
	var LOGO_SIZE_PX = 64;
	var LOGO_INTRO_S = 1.8;
	var LOGO_ROCKET_PARTS = ["outline", "rocket", "porthole", "lens"];
	var logoMouse = { x: 0, y: 0 };

	function easeOutCubic(p){ return 1 - Math.pow(1 - p, 3); }

	function easeOutBack(p){
		var c = 1.70158;
		return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2);
	}

	// Pure pose of the whole logo: t = seconds since the panel became visible.
	function logoPose(t, mouse){
		var p = Math.min(t / LOGO_INTRO_S, 1);
		var idle = 1 - Math.pow(1 - p, 4);
		return {
			scale: Math.max(easeOutBack(p), 0.001),
			lift: (1 - easeOutCubic(p)) * -1.6 + Math.sin(t * 1.3) * 0.03 * idle,
			yaw: (1 - easeOutCubic(p)) * 4 * Math.PI + (Math.sin(t * 0.8) * 0.4 + mouse.x * 0.5) * idle,
			pitch: (Math.sin(t * 0.6) * 0.08 - mouse.y * 0.3) * idle
		};
	}

	function buildLogoMesh(part){
		var geo = new THREE.BufferGeometry();
		geo.addAttribute("position", new THREE.BufferAttribute(new Float32Array(part.pos), 3));
		geo.setIndex(new THREE.BufferAttribute(new Uint16Array(part.idx), 1));
		geo.computeVertexNormals();
		var mat = new THREE.MeshPhongMaterial({
			color: part.color, emissive: part.emissive, shininess: 30 + 90 * (1 - part.roughness),
			specular: 0x333333, shading: THREE.FlatShading
		});
		var mesh = new THREE.Mesh(geo, mat);
		mesh.name = part.name;
		return mesh;
	}

	function buildLogoScene(parts){
		var scene = new THREE.Scene();
		var pivot = new THREE.Group();
		var model = new THREE.Group();
		model.rotation.x = Math.PI / 2; // glb Y-up logo face -> camera (+Z)
		parts.map(buildLogoMesh).forEach(function(m){ model.add(m); });
		pivot.add(model);
		scene.add(pivot, new THREE.AmbientLight(0xffffff, 0.55));
		var key = new THREE.DirectionalLight(0xffffff, 0.9);
		key.position.set(-1, 2, 3);
		scene.add(key);
		return { scene: scene, pivot: pivot, model: model };
	}

	function animateLogoParts(model, t){
		var wave = Math.sin(t * 2);
		model.children.forEach(function(m){
			if(LOGO_ROCKET_PARTS.indexOf(m.name) >= 0) m.position.set(0.02 * wave, 0.04 + 0.03 * wave, -0.02 * wave); // model rot: local Y = depth, -Z = up
			if(m.name == "swoosh") m.scale.set(1 + 0.03 * Math.sin(t * 9), 1, 1 + 0.05 * Math.sin(t * 7 + 1));
			if(m.name == "lens") m.material.emissive.setRGB(0.1, 0.3 + 0.2 * wave, 0.6 + 0.3 * wave);
		});
	}

	function startLogo3D(canvas, parts){
		var renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
		renderer.setPixelRatio(window.devicePixelRatio || 1);
		renderer.setSize(LOGO_SIZE_PX, LOGO_SIZE_PX, false);
		var camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
		camera.position.set(0, 0, 3.8);
		var s = buildLogoScene(parts);
		var introStart = null;
		$(document).on("mousemove", function(e){
			logoMouse = { x: e.clientX / window.innerWidth * 2 - 1, y: e.clientY / window.innerHeight * 2 - 1 };
		});
		(function loop(now){
			requestAnimationFrame(loop);
			if(!$("#start").is(":visible")){ introStart = null; return; }
			if(introStart === null) introStart = now;
			var t = (now - introStart) / 1000, pose = logoPose(t, logoMouse);
			s.pivot.rotation.set(pose.pitch, pose.yaw, 0);
			s.pivot.position.y = pose.lift;
			s.pivot.scale.setScalar(pose.scale);
			animateLogoParts(s.model, t);
			renderer.render(s.scene, camera);
		})(performance.now());
	}

	$.getJSON(LOGO_URL).done(function(parts){
		startLogo3D(document.getElementById("logo3d"), parts);
	}).fail(function(xhr){
		throw new Error("logo3d: cannot load " + LOGO_URL + " status=" + xhr.status);
	});
