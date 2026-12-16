import * as T from 'three'

// Sample wear in vehicle coordinates so the dents stay on the hit corner.
export function mountBodyDamage(mesh, wheelMeshes) {
  const damage = new T.Vector4()
  const arenaFinish=new T.Vector4()
  const positions = `
    float cornerFalloff( vec3 p, vec3 center ) {
      vec3 offset = (p - center) / vec3(0.95, 0.76, 1.15);
      return 1.0 - smoothstep(0.12, 1.13, length(offset));
    }
    vec4 cornerWeights( vec3 p ) {
      return vec4(cornerFalloff(p, vec3(-0.94,0.46,-1.80)),
                  cornerFalloff(p, vec3( 0.94,0.46,-1.80)),
                  cornerFalloff(p, vec3(-0.94,0.47, 1.78)),
                  cornerFalloff(p, vec3( 0.94,0.47, 1.78)));
    }
  `
  const painted = /^(body|Body_Colour|car_paint|Paint1Mtl|Main_Body|black$|blkmetal|Carbon|fibre|Meshpart5Mtl)/i
  mesh.traverse((part)=>{
    if(!part.isMesh||wheelMeshes.includes(part)||!painted.test(part.userData.originalFinish??''))return
    const toCar = part.matrixWorld.clone(), fromCar = toCar.clone().invert()
    const finish = part.material.clone()
    finish.customProgramCacheKey=()=> 'localized-body-damage-v2'
    finish.onBeforeCompile = shader => {
      shader.uniforms.carDamage = { value:damage }
      shader.uniforms.arenaFinish = { value:arenaFinish }
      shader.uniforms.toCarSpace = { value:toCar }
      shader.uniforms.fromCarSpace = { value:fromCar }
      shader.vertexShader=shader.vertexShader.replace('#include <common>',`
        #include <common>
        uniform mat4 toCarSpace;
        uniform mat4 fromCarSpace;
        uniform vec4 carDamage;
        varying vec3 impactLocation;
        ${positions}
      `).replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 carPoint=(toCarSpace * vec4(transformed,1.)).xyz;
        impactLocation=carPoint;
        float dent=clamp(dot(cornerWeights(carPoint),carDamage),0.,1.);
        float wrinkle=0.73+0.27*sin(carPoint.z*22.+carPoint.y*29.);
        carPoint.x-=sign(carPoint.x)*dent*0.32*wrinkle;
        carPoint.z-=sign(carPoint.z)*dent*0.29*wrinkle;
        carPoint.y-=dent*0.13*wrinkle;
        transformed=(fromCarSpace*vec4(carPoint,1.)).xyz;
      `)
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`
        #include <common>
        uniform vec4 carDamage;
        uniform vec4 arenaFinish;
        varying vec3 impactLocation;
        ${positions}
      `).replace('#include <color_fragment>',`
        #include <color_fragment>
        float wear=clamp(dot(cornerWeights(impactLocation),carDamage),0.,1.);
        float groove=abs(sin(impactLocation.y*81.+impactLocation.z*7.+impactLocation.x*15.+sin(impactLocation.x*9.+impactLocation.z*7.)*1.28));
        float grain=sin(impactLocation.z*138.0+impactLocation.x*189.0)*sin(impactLocation.y*139.0+impactLocation.z*63.0);
        float stripped=smoothstep(.16,.52,wear)*smoothstep(.72,.99,groove+grain*.20);
        vec3 scrapedUndercoat=mix(vec3(.018,.020,.024),vec3(.47,.50,.54),smoothstep(.87,.99,groove));
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*(1.-wear*.57)+vec3(.045)*wear,step(.035,wear));
        diffuseColor.rgb=mix(diffuseColor.rgb,scrapedUndercoat,stripped*.84);
        float charcoal=arenaFinish.x*(.78+.16*grain);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.047,.039,.036),charcoal);
        vec4 struck=cornerWeights(impactLocation);
        float hotCorner=struck[int(arenaFinish.w)]*arenaFinish.y;
        diffuseColor.rgb+=vec3(.95,.29,.045)*hotCorner+vec3(.08,.46,.28)*arenaFinish.z;
      `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,.86,max(smoothstep(.045,.55,wear),arenaFinish.x));
      `)
    }
    part.material=finish
  })
  return (values,scorch=0,flash=0,repair=0,corner=0)=>{
    damage.set(...values)
    arenaFinish.set(scorch,flash,repair,corner)
  }
}
