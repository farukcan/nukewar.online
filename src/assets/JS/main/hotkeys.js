	//
	//	Hotkeys (RTS-style keyboard controls)
	//	Camera and zoom work everywhere; selection and actions only while in a game.
	//	File is slightly over 100 lines: key tables, pure city helpers and the single listener belong together.
	//

	// Pan direction per physical key: [lat, lon]
	var PAN_KEYS = {
		KeyW : [1,0], ArrowUp : [1,0],
		KeyS : [-1,0], ArrowDown : [-1,0],
		KeyA : [0,-1], ArrowLeft : [0,-1],
		KeyD : [0,1], ArrowRight : [0,1]
	};

	// Action card hotkeys: key -> action function (cards show matching badges in index.html)
	var ACTION_KEYS = {
		n : InterfaceActionNuke,
		r : InterfaceActionRepair,
		t : InterfaceActionTransport,
		b : InterfaceActionBuild,
		f : InterfaceActionDefense
	};

	var HANDLED_GAME_KEYS = /^(Tab|Enter| |\.|h|[1-9]|[nrtbf])$/;
	var pressedPanKeys = {};

	function isTyping(target){
		return /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName);
	}

	function ownCityNames(){
		return Object.keys(Countries[your_county].cities);
	}

	function commandCenterCity(){
		var cities = Countries[your_county].cities;
		return ownCityNames().filter(function(name){
			return cities[name].build && cities[name].build.type == "center";
		})[0];
	}

	// Next (step=1) or previous (step=-1) item of a list, wrapping around.
	function cycleCity(list, current, step){
		var i = list.indexOf(current);
		if(i === -1) return step > 0 ? list[0] : list[list.length-1];
		return list[(i + step + list.length) % list.length];
	}

	function hotkeySelectCity(name){
		if(!name) return;
		selected_city = name;
		InterfaceOnSelectCity();
	}

	function updatePanKeys(){
		panKeys.lat = 0;
		panKeys.lon = 0;
		for(var code in pressedPanKeys){
			panKeys.lat += PAN_KEYS[code][0];
			panKeys.lon += PAN_KEYS[code][1];
		}
	}

	function closePanels(){
		$("#control").fadeOut(100);
		$("#help").fadeOut(100);
		document.activeElement.blur();
	}

	function handleGameKey(e, key){
		if(key === "Tab") return hotkeySelectCity(cycleCity(ownCityNames(), selected_city, e.shiftKey ? -1 : 1));
		if(key === ".") return hotkeySelectCity(cycleCity(readyLaunchers(Countries[your_county], Date.now()), selected_city, 1));
		if(key === "h") return hotkeySelectCity(commandCenterCity());
		if(key === "Enter") return $("#chatinput").focus();
		if(key === " ") return lastEventGPos && camera.GoTo(new GPos(lastEventGPos.lat, lastEventGPos.lon)); // copy: camera mutates its GPos
		if(/^[1-9]$/.test(key)) return hotkeySelectCity(ownCityNames()[Number(key)-1]);
		if(ACTION_KEYS[key] && $("#control").is(":visible")) ACTION_KEYS[key]();
	}

	window.addEventListener("keydown", function(e){
		if(e.key === "Escape") return closePanels();
		if(e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;

		if(PAN_KEYS[e.code]){
			pressedPanKeys[e.code] = true;
			updatePanKeys();
			return e.preventDefault();
		}
		if(e.key === "+" || e.key === "=" || e.key === "PageUp"){ zoomin(); return e.preventDefault(); }
		if(e.key === "-" || e.key === "_" || e.key === "PageDown"){ zoomout(); return e.preventDefault(); }

		// only letters are case-folded; named keys (Tab, Enter) keep their names
		var key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
		if(currentState !== 'game' || !HANDLED_GAME_KEYS.test(key)) return;
		e.preventDefault();
		if(!e.repeat) handleGameKey(e, key);
	});

	window.addEventListener("keyup", function(e){
		delete pressedPanKeys[e.code];
		updatePanKeys();
	});

	window.addEventListener("blur", function(){
		pressedPanKeys = {};
		updatePanKeys();
	});
