	// Air defense visibility: shield rings over own cities, HUD counter text, first-build tip.
	// Server rule: any enemy missile aimed at ANY city of the country consumes one air defense.

	var adTipShown = false;
	var shieldRings = {};

	var shieldRingTexture = (function(){
		var canvas = document.createElement("canvas");
		canvas.width = 128;
		canvas.height = 128;
		var ctx = canvas.getContext("2d");
		ctx.strokeStyle = "rgba(80,255,140,0.9)";
		ctx.lineWidth = 8;
		ctx.beginPath();
		ctx.arc(64, 64, 56, 0, Math.PI * 2);
		ctx.stroke();
		var texture = new THREE.Texture(canvas);
		texture.needsUpdate = true;
		return texture;
	})();

	function countAirDefenses(cities){
		var count = 0;
		for(var name in cities){
			if(cities[name].build && cities[name].build.type == "airdefense") count++;
		}
		return count;
	}

	function getShieldRing(cityName, city){
		if(!shieldRings[cityName]){
			var ring = new THREE.Sprite(new THREE.SpriteMaterial({ map: shieldRingTexture, transparent: true, opacity: 0.7, fog: true }));
			ring.scale.set(.045, .045, .045);
			ring.position.copy(new GPos(city.position.lat, city.position.lon).toVector3(0.5153));
			ring.visible = false;
			scene.add(ring);
			shieldRings[cityName] = ring;
		}
		return shieldRings[cityName];
	}

	function hideShieldRings(){
		for(var name in shieldRings) shieldRings[name].visible = false;
	}

	function updateShieldRings(cities, count){
		hideShieldRings();
		for(var name in cities){
			getShieldRing(name, cities[name]).visible = (count > 0 && !cities[name].bombed);
		}
	}

	function airDefenseStatusHtml(count){
		var ready = count > 0;
		var tooltip = ready
			? translate("Air defense ready") + ": " + translate("Auto-shoots the next enemy missile aimed at any of your cities")
			: translate("No air defense") + ": " + translate("Your cities are unprotected");
		return "<adstatus class='" + (ready ? "adready" : "adnone") + "' title='" + tooltip + "'>"
			+ "<img src='images/airdefense.svg' width='18px' /> <b>&times;" + count + "</b>"
			+ "<h1 lang='en'>Air defense</h1></adstatus>";
	}

	function showAirDefenseTip(count){
		if(count == 0 || adTipShown) return;
		adTipShown = true;
		Notice("<b lang='en'>Air defense is automatic: it shoots down the next enemy missile aimed at ANY of your cities, then it is used up.</b>");
	}

	function resetAirDefenseUI(){
		adTipShown = false;
		hideShieldRings();
	}
