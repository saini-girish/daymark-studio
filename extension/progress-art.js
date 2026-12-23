/* Low-resolution pixel art. Coordinates are in canvas pixels. */
const daymarkArt = (() => {
  const width = 460, height = 112
  const ink = '#151b37', cream = '#fff3cd'
  const ease = x => 1 - (1 - Math.max(0, Math.min(1, x))) ** 3
  const palette = ['#fcbf49', '#ff6473', '#a499ff', '#8df2df', '#fff1be']
  const sprite = (g, x, y, facing = 1) => {
    g.save()
    g.translate(Math.round(x), Math.round(y))
    g.scale(facing, 1)
    return () => g.restore()
  }

  function brush(g) {
    let seed = 1564
    const rand = () => ((seed = seed * 48271 % 2147483647) / 2147483647)
    const rect = (x, y, w, h, color) => {
      g.fillStyle = color
      g.fillRect(Math.round(x), Math.round(y), w, h)
    }
    function poly(points, color) {
      for (let y = Math.floor(Math.min(...points.map(p => p[1]))); y < Math.max(...points.map(p => p[1])); y++) {
        const edges = []
        points.forEach(([x, py], i) => {
          const [nx, ny] = points[(i + 1) % points.length]
          if ((py <= y + .5) !== (ny <= y + .5)) edges.push(x + (y + .5 - py) * (nx - x) / (ny - py))
        })
        edges.sort((a, b) => a - b)
        for (let i = 0; i < edges.length - 1; i += 2) {
          const x = Math.floor(edges[i])
          rect(x, y, Math.ceil(edges[i + 1]) - x, 1, color)
        }
      }
    }
    function disc(x, y, radius, color) {
      for (let j = -radius; j <= radius; j++) {
        const half = Math.round(Math.sqrt(radius ** 2 - j ** 2))
        rect(x - half, y + j, half * 2 + 1, 1, color)
      }
    }
    function sky(colors) {
      const gradient = g.createLinearGradient(0, 0, 0, height)
      colors.forEach((c, i) => gradient.addColorStop(i / (colors.length - 1), c))
      rect(0, 0, width, height, gradient)
    }
    function scatter(count, colors, top = 0, bottom = height) {
      for (let j = 0; j < count; j++) rect(rand() * width, top + rand() * (bottom - top), 1 + Math.floor(rand() * 2), 1, colors[j % colors.length])
    }
    function glitter(x, y, phase, count, spread, colors = palette) {
      for (let j = 0; j < count; j++) {
        const dx = (rand() - .5) * spread
        const dy = rand() * 61
        const t = Math.min(1, phase * 1.6)
        const size = 1 + Math.floor(rand() * 3)
        const px = x + t * dx
        const py = y - t * (dy + 11) + t ** 2 * (j % 16)
        rect(px, py, size, j % 2 ? 2 : size, colors[j % colors.length])
      }
    }
    return {rect, poly, disc, sky, scatter, glitter, rand, g}
  }

  function runner({g, rect:r, poly:p}, x, y, phase, won) {
    const end = sprite(g, x, y)
    const bob = won ? 0 : Math.round(Math.sin(phase * 2) * 2)
    r(-27, 0, 57, 2, '#893a3c')
    if (won) {
      r(-9, -19, 7, 15, '#222941'); r(3, -19, 7, 15, ink)
      r(-12, -4, 11, 4, cream); r(3, -4, 11, 4, cream)
      for (const sign of [-1, 1]) {
        p([[sign * 6,-33],[sign * 17,-42],[sign * 22,-57],[sign * 26,-56],[sign * 23,-39],[sign * 9,-25]], '#c77a48')
        r(sign * 24 - 2, -58, 5, 5, '#f0a972')
      }
    } else {
      const stride = Math.round(Math.sin(phase) * 5)
      p([[-6,-24],[-19,-13],[-26,-6 + stride],[-21,-3 + stride],[-13,-10],[6,-20]], ink)
      p([[3,-23],[20,-16 - stride],[17,-7],[11,-2],[7,-5],[11,-14 - stride],[-2,-13]], '#2b3954')
      p([[-26,-8 + stride],[-21,-4 + stride],[-24,1 + stride],[-34,1 + stride],[-34,-2 + stride]], '#ffd655')
      r(8, -4, 11, 4, cream)
      p([[0,-36],[8,-31],[21,-35 + stride],[24,-44 + stride],[28,-44 + stride],[27,-33 + stride],[9,-24]], '#d4854e')
      p([[-4,-34],[-17,-29],[-24,-19 - stride],[-29,-20 - stride],[-22,-33],[-7,-42]], '#a85d3e')
    }
    g.translate(0, bob)
    p([[-4,-44],[8,-41],[12,-34],[4,-18],[-11,-18],[-11,-29]], '#f0ad29')
    p([[-4,-43],[6,-41],[7,-35],[1,-23],[-9,-22],[-6,-32]], '#ffdc58')
    r(0,-27,6,4,'#fff1c0'); r(7,-39,3,12,'#c78328')
    r(-1,-50,12,9,'#d38a59'); r(7,-47,7,5,'#eeae73')
    r(-3,-53,13,5,ink); r(-4,-50,4,6,ink); r(2,-48,12,2,'#ffdc58'); r(9,-46,3,1,ink)
    end()
  }
  function track(b, progress, time, finale, avatar) {
    const {rect:r, poly:p, sky, rand} = b
    sky(['#4d9bd5','#b7e4ee','#fff1d3'])
    for (let x = 0; x < width; x += 13) {
      const h = 6 + Math.round(rand() * 15)
      r(x, 45 - h, 16, h, '#627795')
      if (x % 4 === 0) r(x + 3, 43 - h, 6, 3, '#4e6383')
    }
    for (let x of [72, 332]) {
      r(x, 25, 2, 25, '#627795'); r(x-8, 20, 18, 5, '#435371')
      for (let j = 0; j < 4; j++) r(x-6+4*j,21,3,2,cream)
    }
    r(0,43,width,25,'#26324f')
    for (let y of [46,52,58,64]) {
      r(0,y + 2,width,1,'#485472')
      for (let j = 0; j < 190; j++) r(rand()*width,y+rand()*3,1+Math.floor(rand()*3),1+Math.floor(rand()*2),['#738dac','#f5d1a3','#c98298','#9dd9df','#f7f0d2'][j%5])
    }
    r(0,68,width,10,'#54a86b'); r(0,72,width,1,'#86cd8b')
    r(0,78,width,34,'#b84840'); r(0,79,width,2,'#e36c56')
    for (let y of [82, 95, 110]) r(0,y,width,1,'#ffe0ad')
    for (let j = 0; j < 7; j++) for (let k = 0; k < 3; k++) r(369+k*4,82+j*4,4,4,(j+k)%2?ink:cream)
    const runnerLook={...normalizeAvatar(avatar),top:'#f0ad29',bottom:'#243b73',shoes:'#f6d56c',outfit:'T-shirt',accessory:'None'}
    if (finale > 0) {
      const turn = ease(finale)
      const x = 372+24*ease(finale*2)
      person(b, x, 102, time, runnerLook, 'run')
      if (finale > .22) b.glitter(394, 86, turn, 63, 151)
      else p([[381,57],[400,74],[404,71],[384,54]], '#fff2d4')
    } else {
      person(b, 133+239*progress, 102, time, runnerLook, 'run')
    }
  }

  function rocket(b, x,y, landed, motion) {
    const {g, rect:r, poly:p, disc:d} = b, end = sprite(g,x,y)
    if (landed) {
      p([[-10,19],[-19,28],[-22,28],[-15,15]], '#6f5668')
      p([[12,16],[21,26],[23,29],[17,29],[8,21]], '#a77c85')
      r(-24,28,10,2,cream); r(16,28,9,2,cream)
    } else {
      p([[-22,14+motion],[-11,9],[-5,12],[5,10],[14,-3],[13,13],[2,23],[-14,24]], '#e8735c')
      p([[-16,16+motion],[-6,13],[3,10],[7,13],[-3,20]], '#ffbb6b')
      p([[-11,17+motion],[-4,14],[3,14],[-2,18]], cream)
    }
    p([[0,-34],[9,-24],[14,-10],[14,12],[9,21],[-9,21],[-14,12],[-13,-11],[-7,-28]], '#242649')
    p([[0,-31],[7,-22],[11,-9],[11,12],[7,18],[-9,18],[-12,10],[-11,-12],[-6,-25]], '#ede4d5')
    p([[1,-29],[7,-21],[11,-9],[11,12],[7,18],[0,18],[6,5],[6,-14]], '#aeb4c3')
    p([[0,-31],[7,-22],[9,-16],[-9,-16],[-6,-25]], '#e75d55')
    p([[-11,0],[-19,11],[-20,21],[-10,17]], '#ed705c')
    p([[11,0],[18,10],[19,20],[10,17]], '#b5484d')
    d(1,-8,7,'#353d66');d(1,-8,5,'#5075a9');r(-2,-11,5,2,'#b3efff')
    r(-7,8,4,4,'#d36e69');r(-6,8,2,1,'#ffcc9c')
    if (landed) {r(3,3,7,13,'#333351');p([[8,15],[21,27],[13,27],[4,15]],'#b9a1a0')}
    end()
  }
  function martian(b, x, y, wave, astronaut) {
    const {g, rect:r, poly:p, disc:d} = b, end = sprite(g,x,y)
    const tint = astronaut ? '#e9ded0' : '#7ab87f'
    p([[-4,-13],[5,-13],[8,-6],[4,-2],[-4,-2],[-7,-7]], tint)
    r(-4,-4,3,4,ink);r(2,-4,3,4,ink)
    d(0,-18,astronaut?7:6, tint)
    if (astronaut) {r(-5,-21,10,5,'#41496b');r(-4,-20,6,1,'#97deed')}
    else {r(-4,-20,2,3,ink);r(2,-20,2,3,ink);r(-1,-25,1,3,'#7ab87f');r(-2,-26,3,1,'#b1f0a2')}
    p([[3,-12],[8,-14+wave],[11,-20+wave],[13,-18+wave],[10,-11+wave],[6,-7]], tint)
    end()
  }
  function mars(b, progress, time, finale) {
    const {g, rect:r, poly:p, disc:d, sky, scatter} = b
    sky(['#161131','#29224b','#795272'])
    scatter(122,['#655584','#aca4ce','#eee1cc'],0,95)
    for (let i = 0; i < 7; i++) r(30+i*48,19+i%3*12,4,1,'#b29cb9')
    if (!finale) {
      d(388,57,34,'#c75a54');d(383,52,30,'#f18361')
      p([[355,53],[377,51],[390,59],[413,56],[414,61],[401,65],[373,59],[357,60]], '#dd6e59')
      for (const [x,y,s] of [[383,43,6],[399,68,6],[370,57,4],[404,48,4]]) {d(x,y,s,'#af4c50');d(x-1,y-1,s-2,'#e37559')}
      const end = sprite(g,140 + 188*progress,57 + Math.round(Math.sin(time)*2))
      g.rotate(Math.PI / 2.9); rocket(b,0,0,false,Math.round(Math.cos(time)*3));end()
      return
    }
    p([[0,81],[65,68],[108,74],[162,67],[203,83],[248,67],[281,71],[326,65],[382,73],[430,63],[460,71],[460,112],[0,112]], '#a35457')
    p([[0,90],[110,83],[179,92],[229,85],[294,88],[367,78],[460,90],[460,112],[0,112]], '#ce795e')
    scatter(132,['#9d5356','#eca47d','#f4b78b'],90,111)
    const phase = ease(finale * 1.6)
    const y = 65 - 28*(1-phase)
    r(287,95,57,2,'#9a5155')
    rocket(b,314,y,phase>.96,0)
    if (phase>.65){
      martian(b,347 + 13*phase,102,2*Math.sin(time*2),true)
      martian(b,409 - 24*phase,103,-2+3*Math.sin(time*2),false)
      martian(b,436 - 30*phase,98,2*Math.cos(time),false)
    }
  }

  function diver(b, x, y, kick, reach) {
    const {g, rect:r, poly:p, disc:d} = b, end = sprite(g,x,y)
    const leg = Math.round(Math.sin(kick) * 4)
    p([[-9,5],[-20,6],[-35,9+leg],[-44,5+leg],[-44,1+leg],[-35,3+leg],[-24,-3],[-9,-4]], '#16324e')
    p([[-17,1],[-29,13-leg],[-41,16-leg],[-44,12-leg],[-33,9-leg],[-26,-2]], '#234963')
    p([[-42,11-leg],[-56,9-leg],[-58,13-leg],[-45,17-leg],[-41,16-leg]], '#f4ad44')
    p([[-42,1+leg],[-55,-7+leg],[-58,-4+leg],[-49,4+leg],[-43,6+leg]], '#efc260')
    p([[-22,-2],[-13,-9],[1,-10],[10,-5],[7,5],[-6,9],[-18,7]], '#213c59')
    p([[-15,-5],[2,-8],[6,-5],[-2,-1],[-16,2]], '#3d6a83')
    r(-19,-13,20,6,'#17334e');r(-18,-15,20,6,'#eaa83d')
    r(-17,-15,16,2,'#ffdd73');r(-12,-15,3,8,'#8e6c50')
    const lift = Math.round(reach * 7)
    p([[3,-2],[12,1],[21,-3-lift],[24,-12-lift],[27,-11-lift],[25,1-lift],[15,8],[5,8]], '#183558')
    r(24,-13-lift,5,5,'#ffce77')
    d(9,-9,8,'#111f3a');r(11,-13,9,7,'#3e8d9a');r(12,-12,7,2,'#a8f7ee')
    r(15,-6,6,3,'#f4be56');r(4,-3,13,2,'#efce91')
    r(20,-16,3,2,'#83d7dc');r(24,-21,2,2,'#83d7dc');r(28,-27,4,3,'#83d7dc')
    end()
  }

  function chest(b, x, y, opened) {
    const {g, rect:r, poly:p} = b, end = sprite(g,x,y)
    const lid = Math.round(16*opened)
    r(-29,5,62,4,'#182b48')
    if(lid){
      p([[-23,-13],[-18,-22-lid],[19,-22-lid],[31,-13-lid],[25,-11],[17,-5]], '#5f352e')
      p([[-21,-14],[-17,-20-lid],[18,-20-lid],[28,-14-lid],[23,-13],[14,-7]], '#a16b3c')
      p([[-21,-14],[-17,-20-lid],[-11,-20-lid],[-13,-12]], '#e5a740')
      p([[15,-11],[18,-20-lid],[23,-18-lid],[22,-13]], '#f3c068')
      p([[-25,-12],[-17,-18],[23,-18],[32,-12],[20,-7]], '#352b3d')
      for(let i=0;i<32;i++)r(-17+(i*19)%38,-16+(i*17)%6,4,2,['#ffdb60','#e6a450','#ffeeb6'][i%3])
    } else {
      p([[-25,-13],[-20,-22],[-14,-25],[16,-25],[27,-21],[32,-13],[21,-7]], '#9b5837')
      r(-17,-23,36,3,'#be7c49')
      p([[-21,-21],[-16,-24],[-10,-24],[-14,-12],[-20,-11]], '#f4bd55')
      p([[14,-25],[21,-23],[24,-12],[18,-10]], '#d99539')
    }
    p([[-25,-13],[19,-13],[19,5],[-24,5]], '#7e4c32')
    p([[19,-13],[32,-13],[30,2],[19,5]], '#63392d')
    for (let j of [-9,-3])r(-24,j,43,1,'#542e2d')
    for (let j of [-21,12]) {r(j,-13,5,18,'#c7903c');r(j,-12,2,16,'#f6c966')}
    r(-25,-13,44,2,'#f0bb51');r(-24,3,43,2,'#d99f48');r(-7,-13,9,8,'#f6cd63');r(-4,-10,3,3,ink)
    end()
  }
  function ocean(b, progress, time, finale) {
    const {rect:r, poly:p, disc:d, sky, rand, scatter} = b
    sky(['#38b9c4','#19678c','#143754','#0d253f'])
    for (const [x,s] of [[110,37],[206,29],[286,23],[376,30],[438,19]]) {
      p([[x,0],[x+s,0],[x+s+48,92],[x-20,92]],'#97f9dc13')
      for(let j=0;j<4;j++)r(x+j*13,3+j%2*4,12,1,'#b5f7de55')
    }
    p([[0,90],[26,77],[64,82],[100,76],[130,86],[170,75],[205,83],[231,69],[262,86],[288,91],[328,81],[374,88],[414,71],[460,77],[460,112],[0,112]],'#194b64')
    p([[0,102],[42,95],[92,96],[121,89],[175,103],[203,99],[245,104],[282,92],[331,100],[367,92],[412,101],[460,88],[460,112],[0,112]],'#376570')
    scatter(182,['#275463','#66968b','#76a293'],99,112)
    scatter(137,['#4798a46e','#aad9bb65','#62d7d276'],5,96)
    for(let i=0;i<8;i++){
      const x=161+i*47+Math.sin(time*.4+i)*5, y=28+Math.round(rand()*32)
      const c=i%3?'#a7d2a8':'#fde8ad'
      p([[x,y],[x+6,y-2],[x+10,y],[x+7,y+3],[x,y+3],[x-4,y+5],[x-4,y-2]],c)
      r(x+8,y,1,1,'#174760')
    }
    for (const [x,h,c] of [[58,14,'#c56872'],[165,19,'#e17974'],[229,13,'#db976d'],[322,12,'#a66d91'],[436,23,'#df777c'],[451,18,'#c0809b']]) {
      for(let j=0;j<h;j++){
        r(x+Math.floor(j/6),108-j,3,2,c)
        if(j>4&&j<h-3){r(x-j*.56,107-j,3,2,c);r(x+j*.62,110-j,2,2,c)}
      }
      for(let j=0;j<7;j++)r(x-8+rand()*20,103-rand()*h*.8,2,2,'#ffd7a770')
    }
    for(const [x,y,c] of [[123,103,'#a09399'],[258,103,'#c99591'],[419,106,'#e3ac7e'],[448,101,'#bdb7a5']]){
      p([[x-9,y],[x-5,y-5],[x+4,y-6],[x+8,y-2],[x+10,y+1],[x-8,y+2]],'#285666')
      p([[x-7,y],[x-4,y-4],[x+4,y-5],[x+6,y-2],[x+3,y]],c)
      r(x-5,y,9,1,'#a1c9b4')
    }
    const opening=ease((finale-.18)*1.5)
    if(opening){
      for (let i=4;i>0;i--) d(389,86,Math.round(i*(6+opening*5)),'#ffe98c1b')
      p([[382,90],[346,37],[385,72],[409,33],[400,76],[433,58],[400,94]],'#ffdc812c')
    }
    chest(b,388,100,opening)
    diver(b,141+progress*187+9*opening,48+progress*19+9*opening,time,opening)
    if(opening)b.glitter(390,83,opening,37,65,['#ffdc70','#fff1b5','#e1a756'])
  }

  function peak(b, progress, time, finale, avatar) {
    const {rect:r, poly:p, sky, disc:d, scatter} = b
    sky(['#6494d3','#bdd9ea','#fff0c6'])
    d(335,25,14,'#ffe7a6')
    const mountains = [[0,88],[53,62],[76,29],[103,54],[138,37],[155,53],[199,29],[234,65],[281,45],[337,16],[360,35],[377,18],[402,44],[432,29],[460,52],[460,112],[0,112]]
    p(mountains,'#657a9e')
    for(const [x,y] of [[76,29],[138,37],[199,29],[337,16],[377,18],[432,29]]) p([[x-22,y+23],[x,y],[x+26,y+26],[x+8,y+14],[x+2,y+19],[x-6,y+13]],'#e7f0f5')
    p([[0,100],[88,85],[142,90],[195,73],[244,68],[287,61],[327,59],[361,53],[405,48],[431,68],[460,77],[460,112],[0,112]], '#4a6877')
    p([[0,104],[85,96],[122,100],[194,84],[233,77],[273,80],[331,65],[374,60],[407,52],[427,71],[460,86],[460,112],[0,112]],'#34505f')
    scatter(76,['#557783','#759597','#aec4bb'],90,111)
    const x=139+progress*262, y=99-progress*46, raise=ease(finale*1.7)
    const climber={...normalizeAvatar(avatar),top:'#d4604b',bottom:'#222949',shoes:'#f6b449',outfit:'Jacket',accessory:'Backpack',accessoryColor:'#f38968'}
    person(b,x,y,time,climber,'hike')
    r(17+x, -27+y-22*raise, 2, 28+22*raise, '#e7dcc1')
    if(finale)p([[19+x,-27+y-22*raise],[36+x,-24+y-22*raise],[33+x,-17+y-22*raise],[19+x,-18+y-22*raise]],'#ffc981')
  }

  function jet(b, x, y, canopy = 0) {
    const {g, rect:r, poly:p} = b, end = sprite(g,x,y)
    p([[-42,0],[-20,-3],[-29,-19],[-21,-21],[3,-6],[14,-7],[30,-4],[43,0],[31,4],[0,5],[-18,8],[-42,6]], '#263b60')
    p([[-42,0],[-15,0],[-29,-18],[-21,-19],[4,-7],[14,-6],[38,-1],[32,2],[-35,4]], '#93b4c7')
    p([[-11,0],[-27,18],[-18,19],[18,2],[7,-1]], '#5c7b9a')
    p([[-31,1],[-43,-13],[-34,-13],[-19,0]], '#c0d4dc')
    r(-44,2,10,3,'#405878');r(-21,0,49,1,'#dce6e4')
    r(5,-2,13,3,'#567993');r(-12,7,9,1,'#e88769')
    if(canopy){
      p([[4,-5],[4,-13-7*canopy],[10,-15-7*canopy],[18,-14-7*canopy],[22,-11-7*canopy],[10,-11-7*canopy],[7,-5]], '#4b728c')
      r(9,-14-7*canopy,8,2,'#a7dce1');r(7,-6,14,3,'#263753');r(11,-7,4,2,'#70899c')
      r(-16,9,24,2,'#45506a');r(-13,8,2,7,ink);r(3,8,2,6,ink)
    }else{
      p([[1,-5],[8,-12],[17,-12],[24,-5]], '#3e6585')
      r(9,-11,10,2,'#8bced8')
    }
    end()
  }
  function pilot(b, x,y,c,toast) {
    const {g,rect:r,poly:p,disc:d} = b, end=sprite(g,x,y)
    p([[-8,-20],[-4,-27],[4,-27],[8,-21],[7,-4],[-6,-4]], c)
    r(-5,-5,4,5,ink);r(3,-5,4,5,ink)
    d(0,-32,5,'#dba379');r(-5,-36,10,4,ink);r(-4,-33,7,1,'#f6c67c')
    p([[5,-24],[11,-18-toast],[17,-22-toast],[18,-18-toast],[11,-14-toast],[5,-19]], c)
    r(16,-23-toast,5,7,'#ffcf79');r(16,-23-toast,5,1,cream)
    end()
  }
  function jets(b, progress, time, finale, avatar) {
    const {rect:r, poly:p, disc:d, sky, rand} = b
    sky(finale? ['#343460','#bc6580','#ffbe88','#f9d6ab'] : ['#377ebe','#82cae0','#d1ecde'])
    if(finale){d(392,49,26,'#ffe4a3');for(let y of [37,46,54,61,69]) r(368,y,49,1,'#ea9987')}
    for(let i=0;i<20;i++){
      const x=i*26,y=18+rand()*60,w=10+rand()*40
      p([[x,y],[x+9,y-3],[x+23,y-3],[x+29,y],[x+w+20,y+1],[x+w+6,y+3],[x+2,y+3]],finale?'#ffe3a656':'#f5fff180')
    }
    if(finale){
      const s=ease(finale*1.65)
      p([[0,82],[61,73],[123,85],[190,75],[246,81],[317,74],[392,82],[460,72],[460,112],[0,112]],'#59637a')
      r(0,86,width,26,'#3c405a');r(0,95,width,1,'#efb18e')
      for(let j=0;j<width;j+=37)r(j,106,22,2,'#a0818e')
      jet(b,270,80 - (1-s)*17,s);jet(b,345,85 - (1-s)*15,s)
      const pilotLook={...normalizeAvatar(avatar),top:'#466a76',bottom:'#34485d',shoes:'#dce4ea',outfit:'Jacket',accessory:'Cap',accessoryColor:'#607989'}
      person(b,377,107,time,pilotLook,'walk')
      pilot(b,414,107,'#536085',Math.round(s*5))
      if(s>.8)b.glitter(397,88,s,48,90,['#ffe8a6','#fff4cf','#ffd192'])
    }else{
      const x=145+240*progress
      for(let [dx, y] of [[-50,29],[0,55],[-50,82]]){
        p([[x+dx-144,y+2],[x+dx-43,y+3],[x+dx-44,y+5],[x+dx-127,y+5]], '#e0f6f5a0')
        jet(b,x+dx,y+2*Math.sin(time))
      }
    }
  }

  function lamborghini(b, x, y, time) {
    const {g, rect:r, poly:p, disc:d} = b
    const end = sprite(g,x,y)
    r(-47,3,99,3,'#161629')
    // Countach-inspired wedge, fixed wing and deep side intake.
    p([[-46,-17],[-38,-18],[-25,-22],[-14,-32],[6,-31],[22,-22],[48,-16],[53,-11],[51,-4],[40,0],[-45,0],[-49,-7]], '#5b2c53')
    p([[-48,-15],[-33,-18],[-20,-22],[-13,-30],[6,-29],[22,-21],[49,-15],[51,-12],[41,-9],[-43,-9]], '#ffc33f')
    p([[-47,-12],[-19,-11],[13,-11],[44,-13],[49,-11],[47,-4],[35,-1],[-44,-1]], '#e19327')
    p([[-46,-5],[-8,-4],[12,-8],[29,-7],[42,-6],[47,-4],[40,-1],[-46,-1]], '#a75a36')
    p([[-20,-21],[-12,-28],[5,-28],[17,-22],[15,-20],[-20,-20]], '#253049')
    p([[-18,-22],[-10,-27],[5,-27],[13,-23],[2,-23]], '#7792b6')
    p([[7,-28],[22,-21],[15,-21],[6,-27]], '#afd2ce')
    p([[-23,-19],[-4,-19],[-16,-11],[-28,-11]], '#3c3950')
    r(-25,-13,10,1,'#806343')
    p([[-45,-23],[-29,-23],[-29,-21],[-44,-20]], '#ffce53')
    p([[-41,-22],[-38,-22],[-39,-15],[-42,-15]], '#db8c2a')
    r(-47,-12,6,2,'#f45374');r(-46,-12,3,1,'#ff8d89')
    p([[36,-16],[43,-15],[48,-14],[46,-12],[37,-13]], '#fff6cf')
    p([[48,-10],[52,-11],[51,-7],[48,-7]], '#ffe3a2')
    r(-43,-8,7,1,'#c97f32');r(0,-17,4,1,'#946133')
    for(const offset of [-29,32]){
      d(offset,-1,8,'#17182e')
      d(offset,-1,5,'#596188')
      d(offset,-1,3,'#a8a7b8')
      r(offset-1+Math.round(Math.sin(time)), -2, 2, 2,'#f0d9c6')
    }
    end()
  }

  function drive(b, progress, time, finale) {
    const {rect:r, poly:p, disc:d, sky, scatter, rand} = b
    sky(['#191635','#422552','#ae546e','#f3a78a'])
    scatter(90,['#fff2c3','#9b8cbd','#d9a9c9'],1,58)
    d(341,42,23,'#ffbd85')
    for(let j=42;j<64;j+=5)r(319,j,46,2,'#df8c83')
    p([[0,67],[39,44],[68,53],[106,43],[145,58],[184,46],[228,58],[265,49],[308,62],[350,57],[407,68],[460,52],[460,112],[0,112]],'#4a355c')
    for(let x=0;x<width;x+=8){
      const h=4+Math.floor(rand()*17)
      r(x,80-h,6,h,'#282844')
      for(let y=81-h;y<77;y+=4)if(rand()>.5)r(x+2,y,2,1,'#d58984')
    }
    r(0,80,width,32,'#29263f')
    for(let y of [82,106,110])r(0,y,width,1,'#cb8784')
    for(let i=0;i<width;i+=22)r(i,96,12,1,'#aa7892')
    for(let j=0;j<5;j++)for(let k=0;k<2;k++)r(393+k*5,83+j*5,5,5,(j+k)%2?cream:'#3b3757')
    const x=137+progress*262
    p([[x+44,89],[x+88,84],[x+84,106],[x+44,96]], '#ead5ac33')
    lamborghini(b,x,103,time)
    if(finale)b.glitter(393,74,ease(finale),96,174)
  }

  const avatarDefaults={skin:'#d79a7a',hair:'#302736',hairStyle:'Short',top:'#739ebe',bottom:'#3c465b',shoes:'#d7dbe4',outfit:'Jacket',build:'Regular',accessory:'None',accessoryColor:'#dfb764',facialHair:'None'}
  const avatarChoices={hairStyle:['Short','Long','Curly','Bun','Buzz cut','Bald'],outfit:['Jacket','Hoodie','T-shirt','Sweater'],build:['Slim','Regular','Broad'],accessory:['None','Glasses','Sunglasses','Cap','Beanie','Backpack','Headphones'],facialHair:['None','Stubble','Beard','Moustache']}
  function normalizeAvatar(raw={}){
    const a={...avatarDefaults}; if(!raw||typeof raw!=='object')return a
    for(const k of Object.keys(a)){
      if(avatarChoices[k]){if(avatarChoices[k].includes(raw[k]))a[k]=raw[k]}
      else if(typeof raw[k]==='string'&&/^#[0-9a-f]{6}$/i.test(raw[k]))a[k]=raw[k].toLowerCase()
    }return a
  }
  function shade(c,f){return '#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(c.slice(i,i+2),16)*f))).toString(16).padStart(2,'0')).join('')}
  // Hair visible below the lower edge of a cap or beanie.
  const hairUnderHat={
    Short:[[-6,-1,4,2],[-5,1,2,2]],
    Long:[[-6,-1,4,5],[-5,4,3,3]],
    Curly:[[-7,-1,5,2],[-8,1,6,2],[-7,3,5,2],[-5,5,2,1]],
    Bun:[[-6,-1,4,2],[-6,1,3,3]],
    'Buzz cut':[[-6,-1,2,2],[-5,1,1,1]],
    Bald:[]
  }
  function avatarHead(b,a,x,y){
    const {rect:r,poly:p,disc:d}=b, skin=a.skin,hair=a.hair,ac=a.accessoryColor
    const wearingHat=a.accessory==='Cap'||a.accessory==='Beanie'
    if(a.hairStyle==='Long'){
      const top=wearingHat?-1:-3
      r(x-7,y+top,6,12-top,hair);r(x-10,y+4,7,8,shade(hair,.78))
    }
    if(a.hairStyle==='Bun'){
      if(wearingHat)d(x-8,y+2,3,hair)
      else d(x-7,y-5,4,hair)
    }
    d(x,y,6,skin);r(x+4,y,3,3,skin);r(x+3,y-1,2,1,ink);r(x+3,y+4,3,1,shade(skin,.75))
    if(wearingHat){
      for(const [dx,dy,w,h] of hairUnderHat[a.hairStyle])r(x+dx,y+dy,w,h,hair)
    }else{
      if(a.hairStyle==='Short'||a.hairStyle==='Long'||a.hairStyle==='Bun')p([[x-6,y-3],[x-4,y-7],[x+3,y-7],[x+6,y-4],[x,y-3],[x-4,y+2]],hair)
      if(a.hairStyle==='Curly'){for(const [dx,dy] of [[-5,-4],[-3,-7],[1,-7],[5,-5],[-6,0]])d(x+dx,y+dy,3,hair)}
      if(a.hairStyle==='Buzz cut'){r(x-5,y-6,10,2,hair);r(x-6,y-4,2,5,hair)}
    }
    if(a.facialHair==='Stubble')r(x+1,y+4,4,2,shade(hair,1.6))
    if(a.facialHair==='Beard')p([[x-2,y+2],[x+1,y+4],[x+6,y+3],[x+5,y+7],[x+1,y+8],[x-2,y+5]],hair)
    if(a.facialHair==='Moustache')r(x+2,y+2,5,1,hair)
    if(a.accessory==='Cap'){p([[x-7,y-3],[x-6,y-8],[x+3,y-8],[x+6,y-4],[x+10,y-3]],ac);r(x+1,y-3,10,2,shade(ac,.8))}
    if(a.accessory==='Beanie'){d(x-1,y-5,6,ac);r(x-7,y-4,13,3,shade(ac,.75));d(x-1,y-12,2,ac)}
    if(a.accessory==='Glasses'||a.accessory==='Sunglasses'){r(x+1,y-2,6,4,a.accessory==='Glasses'?ac:ink);if(a.accessory==='Glasses')r(x+2,y-1,4,2,skin);r(x-3,y-1,4,1,ac)}
    if(a.accessory==='Headphones'){p([[x-7,y],[x-7,y-6],[x-2,y-9],[x+4,y-8],[x+5,y-6],[x-1,y-7],[x-5,y-5],[x-5,y]],ac);r(x-7,y-1,4,7,ac)}
  }
  function person(b,x,y,time,a,mode='walk'){
    a=normalizeAvatar(a);const {g,rect:r,poly:p,disc:d}=b,end=sprite(g,x,y)
    const tired=mode==='walk', rolling=mode==='skate'||mode==='cycle', step=Math.round(Math.sin(time*1.25)*(rolling?1:mode==='run'?8:5)),bob=Math.round(Math.cos(time*2.5)), w=a.build==='Slim'?0:a.build==='Broad'?4:2
    const lean=tired?9:mode==='run'?7:rolling?5:2, headX=lean+3, headY=-35+bob
    r(-15,1,31,2,'#17243555')
    p([[-5,-16],[1,-15],[-3-step,-5],[-7-step,0],[-12-step,0],[-8-step,-5]],shade(a.bottom,.72))
    p([[1,-16],[7,-15],[6+step,-5],[10+step,-2],[10+step,1],[4+step,1],[1+step,-5]],a.bottom)
    r(-13-step,-1,8,3,a.shoes);r(4+step,-1,9,3,a.shoes)
    p([[-7-w,-18],[-6-w,-27+bob],[lean-7,-32+bob],[lean+4+w,-27+bob],[lean+3+w,-19],[4+w,-13],[-6-w,-14]],a.top)
    p([[-5-w,-18],[-4-w,-26+bob],[lean-5,-30+bob],[lean-2,-28+bob],[-3,-17]],shade(a.top,1.17))
    if(a.outfit==='Jacket'){r(lean-1,-28+bob,1,12,shade(a.top,.64));r(-3-w,-18,5,1,shade(a.top,.75))}
    if(a.outfit==='Hoodie'){d(lean-6,-29+bob,5,shade(a.top,.76));r(lean,-24+bob,1,5,'#eee9db');r(lean+3,-24+bob,1,5,'#eee9db')}
    if(a.outfit==='Sweater')r(-5-w,-16,11+w*2,2,shade(a.top,.76))
    if(a.accessory==='Backpack'){r(-10-w,-28+bob,8,13,a.accessoryColor);r(-10-w,-24+bob,7,1,shade(a.accessoryColor,.65));r(-3-w,-28+bob,2,13,shade(a.accessoryColor,.7))}
    const armX=rolling?15:mode==='run'?17:10, armY=rolling?-24:mode==='run'?-23:-10
    p([[lean,-27+bob],[lean+5,-25+bob],[lean+2,-18],[armX,armY],[armX-3,armY+3],[lean-2,-17]],a.outfit==='T-shirt'?a.skin:shade(a.top,.8))
    r(armX-2,armY,4,4,a.skin)
    avatarHead(b,a,headX,headY);end()
  }
  function preview(canvas,avatar){const g=canvas?.getContext?.('2d');if(!g)return;g.clearRect(0,0,canvas.width,canvas.height);const b=brush(g);b.rect(0,0,canvas.width,canvas.height,'#dae8f4');g.save();g.scale(3,3);person(b,canvas.width/6,canvas.height/3-9,0,avatar,'hike');g.restore()}
  function walkHome(b, progress, time, finale, avatar) {
    const {g,rect:r,poly:p,disc:d,sky,scatter}=b
    sky(['#102440','#213b60','#56738d'])
    scatter(100,['#a4bfd1','#547993','#e3d7bb'],1,55)
    d(375,23,12,'#f7dfad');d(370,19,10,'#1c3353')
    for(let x=5;x<460;x+=25){
      const h=20+x%17
      r(x,70-h,21,h,'#223447')
      for(let y=74-h;y<64;y+=8)r(x+6,y,4,3,'#617988')
    }
    r(12,44,86,40,'#253342');r(19,48,66,12,'#c57e49')
    for(const x of [26,41,56])r(x,51,9,5,'#ffcb83')
    r(33,63,40,17,'#4a3943');r(37,65,32,11,'#f2b568')
    // Downtown storefront and the lit apartment lobby at the end of the block.
    r(14,45,82,17,'#6a3946');r(18,48,73,10,'#b65950')
    r(19,48,41,2,'#ffba81')
    const sign={B:['110','101','110','101','110'],A:['010','101','111','101','101'],R:['110','101','110','101','101']}
    Object.values(sign).forEach((glyph,i)=>glyph.forEach((line,y)=>[...line].forEach((bit,j)=>{if(bit==='1')r(68+i*6+j,51+y,1,1,'#fff0b3')})))
    for(const x of [139,228,315]){
      r(x,54,2,34,'#53667d');r(x-3,53,9,2,'#e6c292')
      p([[x-3,55],[x+5,55],[x+16,87],[x-15,87]],'#f5c98124')
    }
    r(370,27,82,61,'#374c60');r(367,27,88,4,'#63778b')
    for(let y=36;y<72;y+=13)for(let x=377;x<445;x+=20){
      r(x,y,11,8,(x+y)%3?'#b48764':'#ffd99c');r(x+5,y,1,8,'#445469')
    }
    const lastSteps=ease(finale)
    const inside=finale>.9
    r(410,66,15,22,inside?'#ffdfa1':'#202b42')
    r(421,77,2,2,'#ffd48b');r(406,87,24,3,'#809096')
    r(0,90,460,22,'#293748');r(0,92,460,1,'#708594')
    for(let x=0;x<460;x+=23)r(x,102,18,1,'#34485a')
    if(inside)return
    const x=100+progress*302+lastSteps*15
    const footY=100-lastSteps*9
    person(b,x,footY,time,avatar,'walk')

  }

  function forest(b,progress,time,finale,avatar){
    const {rect:r,poly:p,disc:d,sky,rand}=b;sky(['#6099bb','#b7d8ca','#f5e5b6']);d(374,22,15,'#ffe9ab')
    for(let layer=0;layer<2;layer++)for(let x=-15;x<480;x+=16+layer*8){const h=24+rand()*32,y=81+layer*6;p([[x-16,y],[x,y-h],[x+16,y]],layer?'#386d61':'#73958b');r(x-2,y-8,4,14,'#695b50')}
    r(0,88,width,24,'#365d49');p([[0,96],[145,91],[270,98],[375,88],[460,94],[460,112],[0,112]],'#b6a286');for(let i=0;i<70;i++)r(rand()*width,96+rand()*16,2,1,'#8c846d')
    r(397,51,5,46,'#7b5a40');r(377,52,46,16,'#dfb87c');p([[422,52],[434,60],[422,68]],'#dfb87c');r(387,58,26,3,'#755c49');r(400,57,3,5,'#755c49')
    person(b,110+progress*283,98,time,avatar,'hike');if(finale)b.glitter(399,73,ease(finale),35,60,['#fff1b8','#e2d78a','#9bd3ab'])
  }
  function skate(b,progress,time,finale,avatar){
    const {rect:r,poly:p,disc:d,sky,rand}=b;sky(['#7aa1d2','#ffb79e','#f9d6a7']);d(356,30,19,'#ffe6a8')
    for(let x=0;x<460;x+=23){const h=18+rand()*35;r(x,78-h,20,h,'#606b8b');for(let y=82-h;y<72;y+=7)r(x+4,y,4,3,'#dfb99b')}
    r(0,79,width,33,'#797e90');r(0,85,width,2,'#c4bec1');r(0,105,width,2,'#5b6177');for(let x=0;x<460;x+=33)r(x,92,23,1,'#a1a4b2')
    p([[386,97],[411,79],[449,79],[449,112],[386,112]],'#454e67');p([[386,97],[411,79],[449,79],[449,82],[411,82],[386,101]],'#e6b78a')
    const x=112+progress*290,y=99-12*ease(finale);person(b,x,y-5,time,avatar,'skate');r(x-17,y-2,34,3,'#d79d54');r(x-15,y-3,30,1,ink);d(x-10,y+3,3,'#2b3247');d(x+10,y+3,3,'#2b3247');if(finale)b.glitter(410,64,ease(finale),44,90)
  }
  // Side-on bicycle sprite. Saddle, pedals and handlebar are shared anchors
  // for the frame and articulated rider; never use the walking sprite here.
  function bicycle(b,x,y,time,avatar){
    const a=normalizeAvatar(avatar),{g,rect:r,poly:p,disc:d}=b,end=sprite(g,x,y)
    const line=(A,B,w,c)=>{const dx=B[0]-A[0],dy=B[1]-A[1],len=Math.hypot(dx,dy)||1,ox=-dy*w/2/len,oy=dx*w/2/len;p([[A[0]+ox,A[1]+oy],[B[0]+ox,B[1]+oy],[B[0]-ox,B[1]-oy],[A[0]-ox,A[1]-oy]],c)}
    const joint=(A,B,C,w1,w2,c)=>{line(A,B,w1,c);d(B[0],B[1],Math.round(w2/2),c);line(B,C,w2,c)}
    const rear=[-23,0],front=[23,0],crank=[-2,-3],saddle=[-11,-25],headTube=[15,-22],bar=[20,-31]
    r(-37,13,74,2,'#344354')
    for(const wheel of [rear,front]){
      const [wx,wy]=wheel;d(wx,wy,12,'#202a3a');d(wx,wy,10,'#b8c6d0');d(wx,wy,9,'#505f70')
      for(let i=0;i<8;i++){const q=i*Math.PI/4+time*2;line(wheel,[wx+Math.cos(q)*8,wy+Math.sin(q)*8],1,'#c4d0d6')}
      d(wx,wy,2,'#dce3e7')
    }
    const frame='#dfa54d',highlight='#ffcc77'
    for(const [A,B] of [[rear,saddle],[rear,crank],[saddle,crank],[saddle,headTube],[crank,headTube]]){line(A,B,4,'#674c39');line(A,B,2,frame)}
    line(saddle,headTube,1,highlight);line(headTube,front,3,'#293746');line(headTube,bar,2,'#b3c1c8');line([16,-31],[24,-31],3,ink)
    r(-16,-27,12,3,ink);d(crank[0],crank[1],4,'#283748');d(crank[0],crank[1],2,'#adb8bf')
    const theta=time*2.4+.65, pedal=phase=>[Math.round(crank[0]+5*Math.cos(phase)),Math.round(crank[1]+5*Math.sin(phase))]
    const backPedal=pedal(theta+Math.PI),nearPedal=pedal(theta),hip=[-10,-29],shoulder=[5,-43],head=[12,-48]
    const pants='#263d56',jersey='#4989b8',shoes='#e9e9dd',build=a.build==='Slim'?0:a.build==='Broad'?3:1
    // Far leg behind the near one, both clipped to their actual pedal positions.
    const leg=(foot,far)=>{const knee=[Math.round(hip[0]+15+(foot[0]-crank[0])*.5),Math.round(-17+(foot[1]-crank[1])*.65)],ankle=[foot[0]-2,foot[1]-2],col=far?shade(pants,.68):pants;joint(hip,knee,ankle,6+build,4,col);r(foot[0]-5,foot[1]-2,10,3,far?shade(shoes,.65):shoes);r(foot[0]-3,foot[1]+1,7,1,ink)}
    line(crank,backPedal,2,'#a7b4be');leg(backPedal,true)
    // Hips rest on the saddle; torso leans forward toward the handlebars.
    p([[-15-build,-31],[-11-build,-38],[0,-46],[8+build,-46],[12+build,-40],[5,-36],[-5,-27],[-14-build,-27]],jersey)
    p([[-13-build,-32],[-9,-38],[1,-44],[5,-44],[-3,-37],[-9,-30]],shade(jersey,1.25))
    r(-13,-29,9,2,shade(jersey,.7));line([5,-43],[10,-35],4,shade(jersey,.73));line([10,-35],bar,3,shade(a.skin,.8))
    line(crank,nearPedal,2,'#cad3d9');leg(nearPedal,false)
    joint([6,-41],[12,-34],[20,-31],5,3,a.skin);line([5,-43],[10,-37],6,shade(jersey,.9));r(18,-33,5,3,a.skin)
    avatarHead(b,{...a,accessory:['Glasses','Sunglasses'].includes(a.accessory)?a.accessory:'None'},head[0],head[1])
    end()
  }
  function cycle(b,progress,time,finale,avatar){
    const {rect:r,poly:p,disc:d,sky}=b
    sky(['#6ea8d4','#b7dce7','#fff2c9']);d(360,24,14,'#fff4b7')
    p([[0,74],[60,40],[105,60],[170,30],[240,62],[310,44],[380,63],[460,35],[460,112],[0,112]],'#6d9c94')
    p([[0,85],[110,63],[165,75],[280,55],[350,74],[460,59],[460,112],[0,112]],'#6d956b')
    r(0,85,width,27,'#646e7d');r(0,87,width,1,'#f0e6bf');for(let x=0;x<width;x+=31)r(x,109,18,1,'#e9dbb4')
    // A chequered finish marker, placed so the bike crosses it at 100%.
    r(391,62,2,45,'#e8e3c9');for(let j=0;j<4;j++)for(let k=0;k<7;k++)r(393+k*3,62+j*3,3,3,(j+k)%2?ink:cream)
    bicycle(b,112+progress*292,94,time,avatar)
    if(finale)b.glitter(398,65,ease(finale),44,95)
  }
  function sail(b,progress,time,finale){
    const {rect:r,poly:p,disc:d,sky,rand}=b;sky(['#367eaa','#91c4d7','#f9d2a3']);d(360,39,24,'#ffe4a1');p([[0,69],[55,50],[100,65],[150,57],[218,75],[300,66],[370,74],[460,61],[460,112],[0,112]],'#496f81');r(0,72,width,40,'#356f90');for(let i=0;i<150;i++)r(rand()*width,73+rand()*39,3+rand()*14,1,['#74abb8','#508ba7','#a6d1d1'][i%3]);r(414,43,13,30,'#ece0c6');r(412,45,17,4,'#ab5b50');r(416,36,9,7,'#f1d38a');p([[410,37],[421,28],[431,37]],'#944d53');r(389,82,71,6,'#9b765e');for(let x=392;x<459;x+=16)r(x,87,3,12,'#665849')
    const x=102+progress*274,y=94+Math.round(Math.sin(time)*2);p([[x-27,y-3],[x+31,y-3],[x+22,y+8],[x-17,y+8]],'#a85c48');r(x-26,y-3,55,2,'#eed9b4');r(x-2,y-54,2,52,'#4b4c59');p([[x-4,y-53],[x-26,y-7],[x-4,y-7]],'#fff0c9');p([[x+1,y-46],[x+26,y-7],[x+1,y-7]],'#edb66e');if(finale)b.glitter(410,53,ease(finale),36,80,['#fff1b5','#ffd093','#c5edee'])
  }
  function train(b,progress,time,finale){
    const {rect:r,poly:p,disc:d,sky,rand}=b;sky(['#749bce','#d5dcdd','#f8d3ac']);d(326,28,15,'#ffe4ad');p([[0,78],[54,41],[104,72],[156,33],[206,58],[258,43],[320,70],[382,37],[460,74],[460,112],[0,112]],'#718da1');r(0,80,width,32,'#6b8b69');r(0,103,width,2,'#424e59');r(0,109,width,2,'#404c56');for(let x=0;x<width;x+=12)r(x,101,3,11,'#ad977d');r(375,52,72,41,'#d7c5a7');p([[368,52],[411,30],[454,52]],'#8a554c');r(405,70,13,23,'#4e6376');for(let x of [382,426])r(x,61,12,10,'#5c8099');r(365,93,95,5,'#e7d5bc')
    const x=118+progress*275,y=99;for(let off of [-70,-33,4]){r(x+off,y-22,35,18,'#3f657b');r(x+off,y-24,35,3,'#e6d3a4');for(let dx of [4,15,26])r(x+off+dx,y-19,7,7,'#bad7dc');d(x+off+8,y-2,4,ink);d(x+off+27,y-2,4,ink)}p([[x+39,y-22],[x+53,y-16],[x+53,y-4],[x+39,y-4]],'#bd7752');r(x+42,y-16,8,5,'#c6e2e3');if(finale)b.glitter(411,55,ease(finale),35,80)
  }
  function moon(b,progress,time,finale){
    const {rect:r,poly:p,disc:d,sky,scatter,rand}=b;sky(['#10172e','#263657','#56657a']);scatter(95,['#f7f0d7','#9bb7d6','#e3c6a3'],2,65);d(352,32,22,'#83b5dd');d(349,29,17,'#a1cfe4');p([[335,21],[351,17],[355,27],[343,32],[340,41],[331,34]],'#6eaa98');p([[357,37],[371,35],[372,44],[362,51]],'#75a790');p([[0,83],[65,67],[118,78],[185,60],[260,79],[320,70],[405,76],[460,65],[460,112],[0,112]],'#62697c');r(0,89,width,23,'#8c8f9e');for(let i=0;i<95;i++)r(rand()*width,90+rand()*22,3+rand()*6,1,'#777c8e');r(406,49,2,49,'#e6e8df');p([[408,49],[438,55],[438,69],[408,62]],'#e69e74');const x=113+progress*278,y=99-Math.abs(Math.round(Math.sin(time)*4));const a={...avatarDefaults,skin:'#b7d8e4',top:'#e2e5e8',bottom:'#d1d6df',shoes:'#eae8df',hairStyle:'Bald',accessory:'Backpack',accessoryColor:'#b0bccc'};person(b,x,y,time,a,'hike');d(x+5,y-35,9,'#e6e9ec');d(x+7,y-35,6,'#44667e');r(x+7,y-39,4,2,'#a8d5e4');if(finale)b.glitter(407,57,ease(finale),35,90)
  }

  function oceanLiner(b,progress,time,finale){
    const {rect:r,poly:p,disc:d,sky}=b
    sky(['#5a8db7','#c7d9e6','#fff1c7'])
    d(373,24,13,'#fff0b0')
    p([[0,80],[70,70],[130,77],[210,66],[300,76],[390,63],[460,72],[460,112],[0,112]],'#64859a')
    r(0,82,width,30,'#3b7496');for(let x=0;x<width;x+=18)r(x,94+((x/18)%2),12,1,'#7ab6c6')
    const iceberg=388
    p([[iceberg,84],[398,54],[420,84]],'#e8f4fa');p([[391,84],[399,66],[412,84]],'#c7e7f2')
    const x=92+progress*248
    const hit=ease(finale)
    if(!finale){
      p([[x-42,86],[x+48,86],[x+34,99],[x-24,99]],'#2e3145')
      p([[x-18,58],[x+8,58],[x+28,86],[x-26,86]],'#1d202d')
      r(x-5,55,2,31,'#c79b52');r(x+10,53,2,33,'#c79b52');r(x+24,58,2,28,'#c79b52')
      for(let sx of [-14,2,16])for(let sy of [63,71,79])r(x+sx,sy,7,4,'#f9dd8f')
    }else{
      const split=14*hit
      const leftX=x-split,rightX=x+split
      p([[leftX-42,86],[leftX+7,86],[leftX+1,99],[leftX-24,99]],'#2e3145')
      p([[rightX+1,86],[rightX+48,86],[rightX+34,99],[rightX+12,99]],'#2e3145')
      p([[leftX-18,58],[leftX+8,58],[leftX+7,86],[leftX-26,86]],'#1d202d')
      p([[rightX+1,60],[rightX+24,60],[rightX+28,86],[rightX+1,86]],'#1d202d')
      r(leftX-5,55,2,31,'#c79b52');r(rightX+10,53,2,33,'#c79b52')
      for(let sx of [-14,2])for(let sy of [63,71,79])r(leftX+sx,sy,7,4,'#f9dd8f')
      for(let sx of [8,22])for(let sy of [65,73,81])r(rightX+sx,sy,7,4,'#f9dd8f')
      for(let i=0;i<12;i++)d(x+Math.sin(i)*18,90+Math.cos(i)*5+hit*5,2,'#cce8f1')
      if(finale>.15)b.glitter(398,56,hit,30,66,['#fff4ca','#cfeff6','#b6d9e5'])
    }
  }

  // Original cinematic pixel-art scenes. All travel is driven by task progress;
  // finale controls the separate completion animation.
  function beam(b,A,B,w,c){const dx=B[0]-A[0],dy=B[1]-A[1],len=Math.hypot(dx,dy)||1,ox=-dy*w/2/len,oy=dx*w/2/len;b.poly([[A[0]+ox,A[1]+oy],[B[0]+ox,B[1]+oy],[B[0]-ox,B[1]-oy],[A[0]-ox,A[1]-oy]],c)}
  function ridge(b,points,c){b.poly([...points,[460,112],[0,112]],c)}
  function starscape(b,colors=['#10112b','#273358','#485273']){b.sky(colors);b.scatter(125,['#f9e9d3','#9caccd','#697ea4'],2,107)}
  function skyline(b,base=83,colors=['#35435e','#1f304b'],lights='#e8bb80'){
    const {rect:r,rand}=b;for(let layer=0;layer<2;layer++){let x=-10;while(x<460){const w=13+Math.floor(rand()*18),h=15+Math.floor(rand()*42),y=base-h+layer*4;r(x,y,w-2,h,colors[layer]);if(layer){for(let i=x+4;i<x+w-3;i+=6)for(let j=y+5;j<base;j+=8)if(rand()>.35)r(i,j,2,3,lights);if(rand()>.72)r(x+w/2,y-8,1,8,colors[layer])}x+=w}}
  }
  function road(b,y=82,c='#3c4356'){const {rect:r}=b;r(0,y,460,112-y,c);r(0,y+1,460,1,'#d8d7c0');for(let x=0;x<460;x+=30)r(x,107,17,1,'#e4d5ab')}
  function checker(b,x,y,h=24){for(let j=0;j<Math.ceil(h/4);j++)for(let k=0;k<3;k++)b.rect(x+k*4,y+j*4,4,4,(j+k)%2?ink:cream)}
  function gear(a,top,bottom,outfit='Jacket',accessory='None',ac='#c8a86d'){return {...normalizeAvatar(a),top,bottom,outfit,accessory,accessoryColor:ac}}
  function car(b,x,y,col,kind='stock',time=0){const {g,rect:r,poly:p,disc:d}=b,end=sprite(g,x,y);const f=kind==='formula',retro=kind==='retro';r(-41,5,83,2,'#20263888');if(f){p([[-38,-8],[-17,-9],[-9,-21],[3,-22],[9,-14],[20,-11],[41,-7],[41,0],[-37,0]],col);r(-42,-16,9,3,col);r(-40,-13,3,11,shade(col,.7));r(32,-5,15,3,col);p([[-17,-9],[3,-11],[18,-7],[7,-2],[-20,-2]],shade(col,.7));r(-4,-20,9,5,'#202b3e');d(2,-19,3,'#e5d0a2');r(-1,-22,7,3,'#efe6ce');r(11,-12,15,2,'#fff1ca')}else{p([[-40,-12],[-24,-16],[-13,-27],[8,-27],[24,-17],[40,-13],[43,-5],[36,2],[-36,2],[-43,-5]],shade(col,.65));p([[-39,-12],[-24,-15],[-12,-25],[8,-25],[24,-16],[39,-12],[39,-7],[-39,-7]],col);p([[-20,-16],[-11,-23],[7,-23],[18,-16]],'#25364f');p([[-10,-22],[6,-22],[13,-17],[2,-17]],'#789bb0');r(-37,-5,74,2,shade(col,.8));r(34,-12,7,3,'#f8f1c2');r(-40,-12,5,3,'#e45d63');if(retro){r(-39,-15,78,2,'#a9c5d0');r(-28,-19,9,2,'#bfc9cf');r(-38,-9,23,1,'#e9d6b4');r(-5,-12,9,2,'#f49f53')}else{r(-7,-13,17,8,'#f1dfad');r(-1,-12,5,6,col);r(-39,-18,12,2,col)}}for(const dx of [-27,28]){d(dx,0,f?9:8,'#151a28');d(dx,0,f?5:4,'#81909d');r(dx+Math.round(Math.sin(time*3)*2)-1,-1,3,2,'#e4e5d5')}end()}
  function timeTravel(b,q,t,f){
    const {rect:r,poly:p,disc:d,g}=b;starscape(b,['#111b3a','#263b5a','#695072']);d(360,24,14,'#e5e5dc');skyline(b,76,['#3f405b','#222a42']);road(b,79,'#292a40');
    const x=124+q*270, trail=Math.round(q*32);
    for(let j=0;j<2;j++){const y=92+j*10;for(let i=0;i<trail;i++){const xx=x-43-i*4;r(xx,y,4,2,i%3?'#ec7840':'#ffcc66')}}
    if(!f||f<.25)car(b,x,98,'#a5b7be','retro',t);
    if(f){
      // A brief directional flash, followed only by the two burning tire tracks.
      if(f<.38){const a=Math.sin(Math.min(1,f/.38)*Math.PI);g.save();g.globalAlpha=a*.9;p([[x-55,89],[x+32,83],[x+43,88],[x+28,92],[x-58,94]],'#d5f6ff');r(x-36,92,78,1,'#ffffff');g.restore()}
      for(let j=0;j<2;j++){const y=92+j*10;for(let i=0;i<37;i++){const xx=x+20-i*5,h=2+((i*7+j*5)%4);p([[xx-2,y+1],[xx,y-h],[xx+2,y-1],[xx+4,y-h+1],[xx+4,y+2]],i%3?'#e97a37':'#ffd264');r(xx,y,3,1,'#fff0a0')}}
    }
    r(389,57,45,16,'#202b42');r(392,60,39,10,'#101927');g.save();g.font='9px monospace';g.fillStyle='#91e7dc';g.fillText(String(Math.round(q*88)).padStart(2,'0')+' MPH',394,68);g.restore()
  }
  function blackHole(b,q,t,f){const {g,rect:r,poly:p,disc:d}=b;starscape(b,['#080c20','#191a36','#493449']);const cx=371,cy=56;g.save();g.translate(cx,cy);g.rotate(-.23);for(let i=6;i>=0;i--){g.strokeStyle=['#af5b49','#dc8d56','#ffc379','#fff2bc','#df8250','#aa5350','#683b52'][i];g.lineWidth=2;g.beginPath();g.ellipse(0,0,37+i*5,10+i*3,0,0,Math.PI*2);g.stroke()}g.restore();d(cx,cy,27,'#080a15');g.save();g.translate(cx,cy);g.rotate(-.23);g.strokeStyle='#ffd99b';g.lineWidth=3;g.beginPath();g.ellipse(0,0,49,15,0,0,Math.PI);g.stroke();g.restore();const x=120+q*227+ease(f)*25,y=60-Math.round(Math.sin(t)*2);if(f<.86){const end=sprite(g,x,y);g.rotate(Math.PI/2);const sc=1-ease(f)*.72;g.scale(sc,sc);rocket(b,0,0,false,2);end()}if(f)b.glitter(cx,cy,ease(f),48,98,['#fddba3','#aeb7e3','#e89c69'])}
  function dinosaur(b,x,y,t){const {g,rect:r,poly:p,disc:d}=b,end=sprite(g,x,y);const step=Math.sin(t*1.5)*7;p([[-15,-31],[-44,-28],[-72,-9],[-57,-27],[-27,-45],[-2,-48],[12,-40],[15,-23],[-6,-16],[-20,-23]],'#526348');p([[4,-40],[14,-67],[33,-70],[46,-61],[45,-49],[27,-46],[20,-36],[11,-24]],'#62734d');p([[25,-56],[46,-56],[43,-48],[25,-49]],'#303c32');for(let i=0;i<4;i++)p([[28+i*4,-56],[30+i*4,-53],[32+i*4,-56]],'#f5e4bb');r(34,-64,4,3,'#d7c568');r(36,-64,2,2,ink);beam(b,[-5,-28],[-12+step,-12],12,'#4b5c43');beam(b,[-12+step,-12],[-4+step,0],7,'#4b5c43');beam(b,[7,-26],[18-step,-13],10,'#718358');beam(b,[18-step,-13],[11-step,0],7,'#718358');r(8-step,-2,15,3,'#718358');beam(b,[14,-35],[24,-27],4,'#526348');end()}
  function dinosaurEscape(b,q,t,f){const {rect:r,poly:p,disc:d,sky,rand}=b;sky(['#3d727d','#88bca0','#d9d7a4']);for(let i=0;i<24;i++){let x=i*22,h=31+rand()*40;r(x,78-h,5,h,'#39584b');d(x+3,78-h,14,'#4b8060');d(x-4,83-h,12,'#5b9065')}ridge(b,[[0,83],[85,72],[160,79],[260,67],[340,79],[460,68]],'#53795b');road(b,89,'#88785d');r(391,33,6,60,'#34484a');r(439,33,6,60,'#34484a');r(390,34,55,7,'#b1a274');for(let j=0;j<4;j++)r(394+j*12,43,2,45,'#c2b384');const x=172+q*216;dinosaur(b,Math.min(x-76,330-ease(f)*48),101,t);const end=sprite(b.g,x,98);p([[-33,-18],[2,-18],[11,-27],[24,-27],[34,-11],[37,0],[-34,0]],'#ab9464');p([[11,-24],[21,-24],[28,-13],[11,-13]],'#435f63');r(-29,-22,25,3,'#334b43');r(-28,-19,4,17,'#715f49');r(31,-10,6,4,'#fff2bd');for(let dx of [-23,23]){d(dx,0,8,ink);d(dx,0,4,'#9b9b86')}end();if(f)b.glitter(410,54,ease(f),28,55,['#e6e3b5','#c1e8b8'])}

  function spaceStation(b,q,t,f){const {rect:r,poly:p,disc:d,g}=b;starscape(b,['#10142d','#202846','#38496b']);const cx=391,cy=53;if(!f||f<.25){d(cx,cy,39,'#6c798f');d(cx-4,cy-5,35,'#a1aebd');d(cx-13,cy-13,12,'#526079');d(cx-11,cy-14,9,'#7e8e9e');r(cx-37,cy+3,74,3,'#384659');for(let i=0;i<7;i++){r(cx-25+i*8,cy+7,3,7,'#758395');r(cx-23+i*8,cy-26,2,6,'#c6ced2')}}if(f){const k=ease(f);d(cx,cy,Math.max(1,Math.round(15+25*k)),'#f1a25b');d(cx,cy,Math.max(1,Math.round(9+17*k)),'#fff2b3');b.glitter(cx,cy,k,95,154,['#ef9263','#ffe3a0','#9aabc0','#fff4cf'])}const x=120+q*218,y=61;const end=sprite(g,x,y);p([[-39,-19],[-23,-19],[8,-5],[29,-3],[39,0],[29,4],[7,5],[-22,19],[-39,19],[-20,3],[-20,-3]],'#b5c5cf');p([[-27,-14],[-20,-15],[9,-3],[19,-2],[-17,0]],'#c76c64');p([[-27,14],[-20,15],[9,3],[19,2],[-17,0]],'#c76c64');r(-14,-4,34,8,'#dbe5de');r(12,-3,9,5,'#54879e');r(-42,-13,10,3,'#e6b15d');r(-42,11,10,3,'#e6b15d');end();if(f>.02&&f<.4)beam(b,[x+40,y],[cx,cy],2,'#d7ffab')}
  function championSteps(b,q,t,f,a){const {rect:r,poly:p,disc:d,sky}=b;sky(['#729bbd','#c7d6d5','#f2c6a5']);d(343,23,13,'#ffe3ac');skyline(b,80,['#849ba6','#526b7b']);for(let i=0;i<11;i++){let x=76+i*30,y=102-i*5;r(x,y,460-x,112-y,'#b5a49a');r(x,y,460-x,2,'#e0d4bc');r(x,y+3,460-x,2,'#8e817b')}r(404,39,47,9,'#ded4bc');for(let i=0;i<4;i++)r(409+i*11,48,5,13,'#b5a49a');const x=105+q*298,y=102-Math.floor((x-76)/30)*5,A=gear(a,'#687f91','#3c4d60','Hoodie');person(b,x,y,t,A,'run');if(f){beam(b,[x+2,y-27],[x-11,y-47],5,A.top);beam(b,[x+9,y-26],[x+22,y-47],5,A.top);d(x-11,y-48,3,A.skin);d(x+22,y-48,3,A.skin);b.glitter(x,y-25,ease(f),45,90,['#ffe7a6','#fff2cd'])}}
  function vaultHeist(b,q,t,f,a){const {rect:r,poly:p,disc:d,sky}=b;sky(['#182941','#4b6174','#81949b']);for(let i=0;i<8;i++){r(88+i*48,9,2,103,'#617887');r(88+i*48,18,43,2,'#82929c')}r(0,95,460,17,'#263c51');for(let i=0;i<4;i++)beam(b,[105,27+i*18],[435,27+i*18],1,'#fa6f7670');r(358,80,82,12,'#536a7c');r(365,76,67,5,'#a4bdc1');const x=399,y=10+q*35-ease(f)*9;const prizeY=f?y+24:69;d(399,prizeY,5,'#f7d378');r(397,prizeY-4,4,7,'#eac363');beam(b,[x-2,0],[x-2,y+12],2,'#b8c6c9');const A=gear(a,'#293347','#20283c','Jacket');const end=sprite(b.g,x,y);p([[-6,-6],[6,-6],[10,10],[5,19],[-7,17],[-10,5]],A.top);beam(b,[-5,-5],[-11,-17],5,A.bottom);beam(b,[5,-5],[11,-17],5,A.bottom);beam(b,[-7,9],[-16,16],5,A.top);beam(b,[7,9],[11,15],4,A.top);beam(b,[11,15],[2,24],3,A.skin);avatarHead(b,A,2,18);end();if(f)b.glitter(399,y+22,ease(f),33,54,['#f8d77e','#e4f6ff'])}

  function stockRace(b,q,t,f){const {rect:r,poly:p,disc:d,sky,rand}=b;sky(['#4593ca','#bfe0df','#f2cf9f']);ridge(b,[[0,65],[63,44],[120,64],[176,45],[220,62],[300,46],[360,63],[460,44]],'#839a93');r(0,64,460,15,'#55656d');for(let i=0;i<95;i++)r(rand()*460,65+rand()*12,3,2,['#e2c38a','#8ab5b6','#db8b79'][i%3]);road(b,81,'#4e5361');checker(b,398,80,32);car(b,225+q*80,80,'#e3b84e','stock',t);car(b,323-q*48,91,'#6ca1ba','stock',t);car(b,120+q*276,103,'#d45b53','stock',t);if(f)b.glitter(405,74,ease(f),65,118)}
  function volcanoQuest(b,q,t,f,a){const {rect:r,poly:p,disc:d,sky,scatter}=b;sky(['#372f48','#915755','#e3a169']);scatter(58,['#f8c590','#db9573'],2,69);ridge(b,[[0,87],[57,52],[91,78],[160,37],[226,69],[297,51],[366,12],[392,18],[460,80]],'#58464e');p([[331,45],[366,12],[392,18],[428,55],[402,39],[389,24],[372,32],[361,47]],'#352d3d');p([[373,17],[390,18],[387,31],[399,44],[387,60],[401,75],[391,80],[381,60],[389,44],[377,34]],'#f09d53');ridge(b,[[0,106],[104,89],[200,91],[280,70],[347,58],[394,55],[460,86]],'#4c3d45');const x=119+q*235,y=102-q*42,A=gear(a,'#78816b','#443947','Jacket');person(b,x,y,t,A,'hike');const k=ease(f);if(f<.85){const ringX=x+15+k*(389-x-15),ringY=y-23-14*Math.sin(k*Math.PI)+k*(60-y+23);d(ringX,ringY,3,'#edc26e');d(ringX,ringY,1,'#5c423f');}if(f)b.glitter(391,59,k,56,65,['#e9824e','#ffdf8c','#f1b26d'])}
  function webSwing(b,q,t,f,a){const {rect:r,poly:p,disc:d,sky}=b;sky(['#547eb0','#a1bad0','#f0b998']);d(349,24,13,'#ffd8aa');skyline(b,112,['#778aa5','#3c506d'],'#e6c495');r(379,79,81,33,'#394e66');r(375,77,85,4,'#8d9ca6');const x=125+q*265,y=f?70:52+Math.sin(q*8+t*.5)*12;const A=gear(a,'#b84c54','#304a75','T-shirt');if(f>.7){person(b,x,77,0,A,'hike');b.glitter(x,65,ease(f),34,62,['#f6e1b2','#d1e8f1']);return}if(!f)beam(b,[x+20,0],[x+7,y-23],1,'#f5f0df');const end=sprite(b.g,x,y);p([[-8,-12],[5,-16],[12,-5],[3,6],[-9,2]],A.top);beam(b,[4,-10],[8,-24],5,A.top);beam(b,[-4,-7],[-17,-11],5,A.top);beam(b,[-4,1],[-13,15],6,A.bottom);beam(b,[-13,15],[-24,12],4,A.bottom);beam(b,[5,3],[14,10],6,A.bottom);beam(b,[14,10],[18,21],4,A.bottom);avatarHead(b,A,5,-19);end();if(f){b.glitter(x,65,ease(f),34,62,['#f6e1b2','#d1e8f1']);r(394,72,12,3,'#c8e0e3')}}
  function desertCountdown(b,q,t,f){const {rect:r,poly:p,disc:d,sky,scatter}=b;sky(['#192337','#59536a','#c69782']);d(355,22,13,'#e3d7bd');ridge(b,[[0,83],[72,62],[120,75],[199,56],[269,72],[330,56],[460,76]],'#68616b');r(0,86,460,26,'#796b65');scatter(100,['#9b8677','#b09b83'],87,112);const x=395;r(x-1,42,3,44,'#45434d');beam(b,[x-15,87],[x,42],2,'#45434d');beam(b,[x+15,87],[x,42],2,'#45434d');r(x-8,57,16,2,'#45434d');r(x-10,69,20,2,'#45434d');r(132,65,70,29,'#303844');r(137,70,60,19,'#141e2d');b.g.save();b.g.font='12px monospace';b.g.fillStyle='#e9b285';b.g.fillText('T−'+String(Math.ceil((1-q)*99)).padStart(2,'0'),145,83);b.g.restore();if(f){const k=ease(f);r(0,0,460,112,'#ffc88e33');p([[x-22,87],[x-13,79],[x-8,53],[x-6,28],[x+8,28],[x+11,61],[x+16,79],[x+23,87]],'#e1ab7b');d(x,76,Math.round(5+15*k),'#e6aa77');const h=Math.round(64-34*k);d(x-14,h+6,Math.round(5+12*k),'#d8a17b');d(x+14,h+7,Math.round(5+12*k),'#efbc8d');d(x,h,Math.round(7+17*k),'#f5c78d');d(x-5,h-6,Math.round(4+12*k),'#ffdbab');r(0,87,460,2,'#f0b688')}}

  function formulaRace(b,q,t,f){const {rect:r,poly:p,disc:d,sky,rand}=b;sky(['#527fb6','#c6dfe2','#f9d6b0']);ridge(b,[[0,69],[56,45],[114,67],[192,49],[268,66],[349,44],[460,64]],'#829a9c');r(0,57,460,22,'#536476');for(let i=0;i<100;i++)r(rand()*460,60+rand()*16,3,2,['#c1cdd1','#e6b47a','#a6bfc7','#cf7f72'][i%4]);r(0,79,460,5,'#acb9ad');for(let x=0;x<460;x+=16){r(x,79,8,4,'#d8655c');r(x+8,79,8,4,'#f4e8d1')}road(b,84,'#424b5a');checker(b,396,84,28);car(b,245+q*60,82,'#4f88ad','formula',t);car(b,125+q*274,100,'#e25248','formula',t);if(f){b.glitter(400,70,ease(f),64,108);r(414,45,4,29,'#d6dee0');p([[418,45],[445,45],[445,59],[418,59]],'#f0e9cd');for(let j=0;j<3;j++)for(let k=0;k<6;k++)r(418+k*4,45+j*4,4,4,(j+k)%2?ink:cream)}}
  function snowboard(b,q,t,f,a){
    const {g,rect:r,poly:p,disc:d,sky,rand}=b;
    sky(['#669cc7','#b9dcea','#eef2e9']);d(349,19,13,'#fff2bc');ridge(b,[[0,76],[68,18],[121,60],[192,19],[242,58],[307,28],[370,65],[460,38]],'#7b9bb9');
    p([[37,45],[68,18],[96,43],[78,36],[69,43],[60,36]],'#eef4f1');p([[160,45],[192,19],[217,42],[197,36],[191,42],[183,35]],'#eef4f1');
    // Continuous downhill piste, upward kicker, then a separate landing slope.
    const ground=[[0,36],[85,45],[160,59],[230,74],[285,86],[301,88],[317,84],[334,72],[340,72],[343,101],[380,94],[407,95],[460,109]];
    ridge(b,ground,'#e8f2f6');p([...ground.map(([x,y])=>[x,y+3]),[460,112],[0,112]],'#ccdfea');
    p([[285,86],[301,88],[317,84],[334,72],[340,72],[340,94],[317,95],[285,92]],'#f5fbfc');beam(b,[317,84],[334,72],2,'#a1c1d5');
    const heightAt=x=>{for(let i=1;i<ground.length;i++)if(x<=ground[i][0]){const [x0,y0]=ground[i-1],[x1,y1]=ground[i];return y0+(y1-y0)*(x-x0)/(x1-x0)}return 109};
    for(let i=0;i<95;i++){const x=rand()*460,y=heightAt(x)+5+rand()*18;if(y<111)r(x,y,2,1,'#b3cbd9')}
    let x=99+q*201,y=heightAt(x)-1,angle=.16;
    if(f){if(f<.2){const z=f/.2;x=300+34*z;y=heightAt(x)-1;angle=.16-.70*z}else if(f<.84){const z=(f-.2)/.64;x=334+79*z;const start=71-16,end=heightAt(413)-1-16;const cy=start+(end-start)*z-43*Math.sin(Math.PI*z);y=cy+16;angle=-.54-2*Math.PI*z+.72*z}else{x=413+15*(f-.84)/.16;y=heightAt(x)-1;angle=.18}}
    const A=gear(a,'#bf6e51','#344b6c','Jacket','Beanie','#e6b96a');
    // Rotate about the rider's centre, not their feet, for a true backflip.
    const end=sprite(g,x,y-16);g.rotate(angle);g.scale(.78,.78);g.translate(0,20.5);
    p([[-22,-3],[20,-3],[25,-7],[25,-2],[19,1],[-20,1],[-25,-2],[-25,-6]],'#487a9c');r(-19,-3,38,1,'#80b3d1');
    beam(b,[-2,-23],[-12,-13],8,A.bottom);beam(b,[-12,-13],[-11,-4],5,A.bottom);beam(b,[1,-22],[13,-12],8,A.bottom);beam(b,[13,-12],[13,-4],5,A.bottom);r(-16,-6,9,4,'#283a4f');r(9,-6,10,4,'#283a4f');p([[-8,-23],[-9,-36],[1,-40],[9,-34],[10,-22]],A.top);beam(b,[-5,-34],[-20,-26],5,A.top);beam(b,[6,-34],[19,-29],5,A.top);d(-20,-26,3,A.skin);d(19,-29,3,A.skin);avatarHead(b,A,4,-44);end();
    if(f>=.84){const z=(f-.84)/.16;for(let i=0;i<18;i++)r(x-15-i*1.5*z,y-2-(i%5)*3*z,2,1,'#ffffff')}
  }
  function cherryBlossom(b,q,t,f){
    const {rect:r,poly:p,disc:d,sky,rand,g}=b;
    sky(['#86b4d1','#d5e6df','#f6d6c9']);d(380,24,15,'#fff0c9');ridge(b,[[0,84],[90,70],[164,81],[254,64],[330,80],[460,66]],'#9db8a7');r(0,91,460,21,'#7d9b7c');for(let i=0;i<70;i++)r(rand()*460,94+rand()*17,2,1,'#aec6a0');
    const x=300,y=101,k=.28+.72*q;g.save();g.translate(x,y);g.scale(k,k);
    // Tapered trunk and asymmetrical branches supporting a broad umbrella-shaped canopy.
    p([[-19,0],[-8,-5],[-5,-27],[-10,-43],[-8,-59],[-2,-63],[2,-44],[7,-31],[6,-8],[17,0],[4,-2],[-3,2],[-9,-1]],'#76534b');
    p([[-7,-4],[-2,-23],[-5,-41],[-5,-54],[-2,-57],[1,-39],[4,-25],[2,-6]],'#a47a66');
    for(const [A,B,w] of [[[0,-26],[-21,-41],7],[[-21,-41],[-42,-52],5],[[-21,-41],[-27,-65],4],[[-5,-42],[-16,-72],5],[[2,-30],[26,-44],7],[[26,-44],[46,-57],5],[[26,-44],[29,-69],4],[[1,-47],[12,-77],5]])beam(b,A,B,w,'#876054');
    // Rounded interlocking blossom masses, broader than they are tall.
    const crowns=[[-47,-49,17,12],[-39,-62,21,14],[-22,-72,23,15],[2,-77,24,16],[26,-70,23,16],[45,-59,22,15],[55,-47,14,10],[31,-46,24,14],[4,-51,28,17],[-24,-46,23,13]];
    function ellipse(cx,cy,rx,ry,c){for(let j=-ry;j<=ry;j++){const w=Math.round(rx*Math.sqrt(Math.max(0,1-j*j/(ry*ry))));r(cx-w,cy+j,2*w+1,1,c)}}
    for(const [cx,cy,rx,ry] of crowns)ellipse(cx,cy,rx,ry,'#c77e96');
    for(const [cx,cy,rx,ry] of crowns){ellipse(cx-1,cy-3,rx-2,ry-2,'#e9a6b9');ellipse(cx-3,cy-6,Math.max(4,rx-7),Math.max(4,ry-6),'#f5c9d1');}
    for(let i=0;i<205;i++){const [cx,cy,rx,ry]=crowns[i%crowns.length],ang=rand()*Math.PI*2,dist=Math.sqrt(rand())*.83,px=cx+Math.cos(ang)*rx*dist,py=cy+Math.sin(ang)*ry*dist-2;r(px,py,2+(i%3),2,['#fbdde0','#f6becb','#e495ad','#fff0e7'][i%4])}
    g.restore();
    for(let i=0;i<Math.round(q*35);i++)r(232+rand()*135,97+rand()*13,3,1,'#efb5c3');
    if(f)for(let i=0;i<42;i++){const px=224+rand()*151+Math.sin(t*.65+i)*10,py=10+((rand()*88+f*40)%98);r(px,py,2+i%2,1+i%2,['#f3b9c6','#fff0e1','#dc92ad'][i%3])}
  }
  function campfire(b,q,t,f,a){
    const {g,rect:r,poly:p,disc:d,sky,rand,scatter}=b;sky(['#17273e','#38546b','#8b7480']);scatter(70,['#c6d9db','#f9e7b9','#7899b0'],0,67);d(365,23,12,'#f3deb2');d(360,19,10,'#24364b');
    for(let i=0;i<18;i++){let x=i*28,h=28+rand()*45;p([[x-16,85],[x,85-h],[x+17,85]],'#344f52');r(x-2,81,4,12,'#4a514f')}r(0,91,460,21,'#465b53');
    const fireX=399;for(let i=0;i<12;i++){const k=i*Math.PI/6;d(fireX+Math.cos(k)*19,99+Math.sin(k)*5,3,'#8a9690')}
    const A=gear(a,'#9b795e','#344b52','Jacket','Backpack','#88795d');
    function logs(x,y){for(let i=0;i<3;i++){let yy=y-i*4;beam(b,[x-10+i*2,yy+2],[x+10+i*2,yy],5,'#956747');beam(b,[x-9+i*2,yy],[x+9+i*2,yy-2],2,'#c09163');d(x+11+i*2,yy,3,'#e0b88a');r(x+10+i*2,yy,2,1,'#a57b55')}}
    if(!f){const x=110+q*247,step=Math.sin(t*1.25)*5,bob=Math.round(Math.cos(t*2.5));const end=sprite(g,x,100);r(-13,1,27,2,'#2d3f3d');beam(b,[-3,-17],[-5-step,-6],7,A.bottom);beam(b,[-5-step,-6],[-9-step,0],5,A.bottom);beam(b,[3,-17],[5+step,-6],7,shade(A.bottom,.77));beam(b,[5+step,-6],[8+step,0],5,A.bottom);r(-11-step,-1,8,3,A.shoes);r(5+step,-1,8,3,A.shoes);r(-12,-29+bob,8,15,A.accessoryColor);p([[-7,-15],[-7,-28+bob],[1,-33+bob],[9,-26+bob],[7,-15]],A.top);beam(b,[4,-27+bob],[13,-20+bob],5,shade(A.top,.8));logs(17,-18+bob);beam(b,[3,-26+bob],[9,-15+bob],5,A.top);beam(b,[9,-15+bob],[23,-17+bob],4,A.top);d(23,-17+bob,2,A.skin);avatarHead(b,A,5,-37+bob);end();return}
    // At completion, kneel, lower the bundle into the stone ring, then light it.
    const lower=Math.min(1,f/.30), ignite=Math.max(0,Math.min(1,(f-.42)/.46));
    const end=sprite(g,357,100);beam(b,[-4,-12],[-11,-3],7,A.bottom);beam(b,[-11,-3],[0,-2],5,A.bottom);beam(b,[3,-12],[12,-6],7,A.bottom);beam(b,[12,-6],[9,0],5,A.bottom);r(6,-1,10,3,A.shoes);p([[-9,-12],[-8,-26],[1,-30],[10,-23],[7,-12]],A.top);r(-14,-26,7,13,A.accessoryColor);avatarHead(b,A,7,-33);beam(b,[6,-24],[16,-15],5,A.top);beam(b,[16,-15],[28+4*lower,-13+9*lower],4,A.top);d(28+4*lower,-13+9*lower,2,A.skin);end();
    logs(374+25*lower,83+17*lower);
    if(f>.33&&f<.52){r(395,91,2,2,'#ffe1a2');r(398,89,1,1,'#fff2cf')}
    if(ignite){const h=6+17*ignite,w=5+7*ignite;d(fireX,91,Math.round(8+12*ignite),'#efaa522e');p([[fireX-w,98],[fireX-w-1,93],[fireX-5,98-h*.7],[fireX-1,91],[fireX+3,98-h],[fireX+6,90],[fireX+w,95],[fireX+w-2,99]],'#e77c45');p([[fireX-5,98],[fireX-3,91],[fireX+1,98-h*.58],[fireX+5,94],[fireX+6,98]],'#ffd67f');for(let i=0;i<9;i++)r(fireX-8+rand()*16,90-rand()*20*ignite,1,1,'#f9d39a')}
  }
  const fish = {
    trout: {
      name: 'Rainbow trout', color: '#80b3a1', fin: '#5d887f', mark: '#dd829c',
      body: [[-15,0],[-8,-5],[6,-5],[14,-2],[17,0],[11,4],[-6,5]],
      tail: [[-13,0],[-23,-7],[-21,0],[-23,7]],
      marks: [[-8,0,19,2],[-6,-4,2,1],[0,-3,1,1],[5,-4,2,1]], eye: [11,-2]
    },
    perch: {
      name: 'Yellow perch', color: '#e8c35e', fin: '#a9683d', mark: '#7e783c',
      body: [[-12,0],[-7,-7],[6,-8],[11,-3],[15,0],[10,6],[-3,7]],
      tail: [[-11,0],[-18,-5],[-18,5]],
      crest: [[-9,-5],[-6,-11],[-3,-8],[0,-12],[3,-8],[6,-10],[8,-5]],
      marks: [[-7,-5,2,10],[-3,-7,2,12],[2,-7,2,12],[7,-6,2,10]], eye: [11,-3]
    },
    bass: {
      name: 'Largemouth bass', color: '#97a765', fin: '#61734b', mark: '#4e6844',
      body: [[-15,0],[-7,-8],[5,-7],[15,-5],[21,-1],[19,5],[9,8],[-6,6]],
      tail: [[-14,0],[-24,-8],[-25,7]],
      crest: [[-10,-5],[-6,-11],[-1,-10],[4,-6]],
      marks: [[-11,0,24,2],[-7,2,16,1],[14,2,6,1]], eye: [14,-3]
    },
    pike: {
      name: 'Northern pike', color: '#728b5b', fin: '#526740', mark: '#d6d492',
      body: [[-20,0],[-14,-4],[7,-4],[13,-2],[24,-2],[24,2],[12,4],[-14,4]],
      tail: [[-19,0],[-28,-6],[-25,0],[-28,6]],
      crest: [[-17,-2],[-21,-8],[-14,-7],[-10,-3]],
      marks: [[-14,-2,2,1],[-11,1,2,1],[-7,-2,2,2],[-3,1,2,1],[1,-2,2,1],[5,1,2,1]], eye: [11,-2]
    },
    bluegill: {
      name: 'Bluegill', color: '#719cc0', fin: '#4f6496', mark: '#e3ac61',
      body: [[-12,0],[-7,-9],[2,-11],[9,-7],[13,-1],[10,5],[4,10],[-5,8]],
      tail: [[-10,0],[-18,-6],[-17,6]],
      crest: [[-8,-7],[-5,-12],[2,-14],[5,-10]],
      marks: [[-4,2,13,3],[-1,5,8,2]], eye: [8,-5], gill: [4,-1]
    },
    walleye: {
      name: 'Walleye', color: '#bcab72', fin: '#777553', mark: '#e8d9a2',
      body: [[-17,0],[-11,-5],[3,-6],[10,-3],[19,0],[12,4],[-5,6]],
      tail: [[-15,0],[-25,-7],[-23,0],[-25,7]],
      crest: [[-10,-4],[-3,-11],[2,-10],[6,-5]],
      marks: [[-24,4,3,3],[-10,2,20,2],[-5,4,9,1]], eye: [11,-2]
    },
    char: {
      name: 'Arctic char', color: '#be725e', fin: '#8e5a55', mark: '#f2cb99',
      body: [[-15,0],[-10,-5],[2,-6],[12,-4],[16,0],[10,5],[-6,6]],
      tail: [[-14,0],[-25,-6],[-22,0],[-25,6]],
      crest: [[-6,-4],[-7,-9],[0,-8],[4,-5]],
      marks: [[-11,0,2,1],[-7,2,2,1],[-3,-2,2,1],[1,1,2,1],[6,-1,2,1],[8,3,2,1]], eye: [11,-2]
    },
    crappie: {
      name: 'Black crappie', color: '#aabda8', fin: '#677c70', mark: '#495f56',
      body: [[-12,0],[-6,-9],[3,-10],[10,-4],[15,0],[10,6],[1,9],[-8,5]],
      tail: [[-10,0],[-21,-8],[-17,0],[-21,8]],
      crest: [[-7,-6],[-7,-12],[-2,-11],[0,-14],[4,-12],[7,-7]],
      marks: [[-7,-4,3,2],[-3,-7,2,2],[-3,0,2,3],[1,-4,2,2],[4,-1,3,2],[1,4,3,2],[7,3,2,2]], eye: [10,-2]
    }
  }

  const fishIds = Object.keys(fish)
  const catchKey = 'daymark.fishing.catch'
  let catchState = {last: null, remaining: []}
  function fishingCatch(advance) {
    try {
      const saved = JSON.parse(localStorage.getItem(catchKey))
      if (saved && Object.hasOwn(fish, saved.last) && Array.isArray(saved.remaining)) {
        catchState = {last: saved.last, remaining: [...new Set(saved.remaining)].filter(id => typeof id === 'string' && Object.hasOwn(fish, id))}
      }
    } catch {}
    if (!advance && catchState.last) return catchState.last
    // At the start of each round, defer the previous fish to a later catch.
    const pool = catchState.remaining.length ? catchState.remaining : fishIds
    const candidates = pool.filter(id => id !== catchState.last)
    const last = candidates[Math.floor(Math.random() * candidates.length)]
    catchState = {last, remaining: pool.filter(id => id !== last)}
    try {localStorage.setItem(catchKey, JSON.stringify(catchState))} catch {}
    return last
  }

  function fishing(b, progress, time, finale, avatar, caught) {
    const {g, rect:r, poly:p, disc:d, sky, rand} = b
    sky(['#75a5c7','#c6dcd8','#f4d8af'])
    d(360,26,16,'#fff0c4')
    ridge(b,[[0,72],[83,49],[160,69],[230,53],[310,70],[393,54],[460,71]],'#819d9b')
    r(0,77,460,35,'#5e91a4')
    for (let i=0;i<110;i++) r(rand()*460,78+rand()*34,5+rand()*12,1,'#a3c6c9')
    r(0,89,247,6,'#9c8066')
    for (let x=116;x<246;x+=20) {
      r(x,91,3,17,'#6c615b')
      r(x,89,1,6,'#d7b797')
    }
    const look = gear(avatar,'#789389','#424b5a','Jacket','Cap','#bcaa76')
    person(b,223,89,0,look,'hike')
    const lift = ease(finale)
    const tip = [303,32-14*lift]
    const float = [335+progress*45,85-44*lift]
    beam(b,[233,68],[277,43-6*lift],2,'#5b473e')
    beam(b,[277,43-6*lift],tip,2,'#c2a476')
    beam(b,tip,float,1,'#e8e9dd')
    d(float[0],float[1],2,'#ec8b64')
    if (!finale) {
      r(float[0]-7,88,15,1,'#cce3df')
      r(float[0]-4,90,10,1,'#b3d5d8')
      return
    }
    const model = fish[caught] || fish.trout
    const restore = sprite(g,float[0],float[1]+9)
    p(model.tail,model.fin)
    if (model.crest) p(model.crest,model.fin)
    p(model.body,model.color)
    for (const [x,y,w,h] of model.marks) r(x,y,w,h,model.mark)
    if (model.gill) r(...model.gill,2,3,model.fin)
    r(...model.eye,2,2,ink)
    restore()
    const splash = Math.max(0,1-finale*1.4)
    if (splash) b.glitter(float[0],85,lift,Math.ceil(26*splash),50,['#e5f1e9','#bde0e2'])
  }

  // Original pixel-art interpretation of a race against a dwindling lifetime.
  function againstTime(b,q,t,f,a){
    const {g,rect:r,poly:p,disc:d,sky,rand,scatter}=b;
    const clamp=v=>Math.max(0,Math.min(1,v)), mix=(a,b,k)=>a+(b-a)*k;
    sky(['#111e31','#334654','#777e79']);
    d(387,19,10,'#d4d8c5');d(383,16,9,'#233345');scatter(45,['#829596','#a4b5b0'],0,44);
    // A deserted industrial street, with a bus stop at the far right.
    for(let x=0;x<460;x+=29){const h=28+Math.round(rand()*30);r(x,77-h,27,h,'#263844');r(x+1,77-h,25,2,'#45545c');for(let yy=82-h;yy<69;yy+=9)for(let xx=x+5;xx<x+25;xx+=9)r(xx,yy,5,5,rand()>.7?'#aeaa77':'#3c525b')}
    for(const x of [103,371]){r(x,43,2,39,'#55636a');r(x-8,42,12,2,'#b0bbad');p([[x-7,45],[x+3,45],[x+25,83],[x-27,83]],'#d4d9ac13')}
    r(395,48,48,3,'#84948d');r(397,51,2,29,'#6c8186');r(439,51,2,29,'#6c8186');r(400,53,37,19,'#52686c');r(402,55,33,15,'#718589');r(404,75,28,3,'#3b535c');r(435,46,2,35,'#8a9d98');r(431,47,10,9,'#a8bdb3');r(433,49,6,2,'#425d64');
    r(0,79,460,5,'#89938d');r(0,84,460,28,'#3f4b51');r(0,85,460,1,'#74858a');for(let x=0;x<460;x+=34)r(x,105,18,1,'#8a9289');
    // The tiny green lifetime display counts down with unfinished work.
    const seconds=Math.max(0,Math.ceil((1-q)*59));
    const label='00:'+String(seconds).padStart(2,'0');
    r(225,7,63,15,'#142c30');r(226,8,61,13,'#193b39');g.save();g.font='bold 11px monospace';g.textAlign='center';g.fillStyle=seconds?'#8cf8b3':'#547b6d';g.fillText(label,256,19);g.restore();
    const A=gear(a,'#465762','#29343d','Jacket','None');
    const B={...normalizeAvatar(),skin:'#d9b195',hair:'#695042',hairStyle:'Long',top:'#b7a991',bottom:'#4c5055',shoes:'#343c42',outfit:'Jacket',accessory:'None'};
    function run(x,face,look,phase){
      const end=sprite(g,x,98,face),step=Math.sin(phase*1.55),bob=Math.round(Math.abs(Math.sin(phase*1.55))*2),w=look.build==='Broad'?2:look.build==='Slim'?-1:0;
      r(-15,2,30,2,'#26353c');
      beam(b,[0,-21],[7+step*10,-12],7,shade(look.bottom,.72));beam(b,[7+step*10,-12],[9+step*14,-2],5,shade(look.bottom,.72));r(6+step*14,-3,9,3,look.shoes);
      beam(b,[-3,-21],[-8-step*10,-12],7,look.bottom);beam(b,[-8-step*10,-12],[-10-step*14,-2],5,look.bottom);r(-14-step*14,-3,9,3,look.shoes);
      beam(b,[3,-33-bob],[-8-step*5,-24],5,shade(look.top,.72));beam(b,[-8-step*5,-24],[-3-step*7,-29],4,shade(look.top,.8));
      p([[-7-w,-21],[-3-w,-34-bob],[7+w,-39-bob],[13+w,-31-bob],[6+w,-20],[-3,-18]],look.top);beam(b,[7,-34-bob],[15-step*5,-25],5,shade(look.top,.88));beam(b,[15-step*5,-25],[20-step*6,-32],4,look.top);d(20-step*6,-32,2,look.skin);r(17-step*6,-31,3,1,'#87ebae');
      avatarHead(b,look,10,-43-bob);end();
    }
    if(!f){run(88+q*148,1,A,t);run(426-q*154,-1,B,t+1.4);return}
    // First catch, then the woman's knees give way and he lowers her to the street.
    const meet=clamp(f/.18), fall=ease(clamp((f-.20)/.58));
    const x=256;
    const ah=[mix(x-11,x-19,fall),mix(77,84,fall)],as=[mix(x-8,x-12,fall),mix(62,75,fall)],ahead=[as[0]+3,as[1]-10];
    const bh=[mix(x+11,x+15,fall),mix(77,88,fall)],bs=[mix(x+7,x-1,fall),mix(63,81,fall)],bhead=[mix(x+8,x-17,fall),mix(54,78,fall)];
    const ank1=[mix(x-19,x-27,fall),98],ank2=[mix(x-5,x+2,fall),98];
    const bk1=[mix(x+6,x+27,fall),mix(88,91,fall)],bk2=[mix(x+17,x+31,fall),mix(88,96,fall)];
    if(meet<1){run(236+8*meet,1,A,t);run(272-9*meet,-1,B,t+1.4);return}
    r(x-37,99,77,3,'#29393e');
    function limb(A,B,C,w,col){beam(b,A,B,w,col);beam(b,B,C,w-2,col)}
    limb(ah,[mix(x-17,x-30,fall),mix(88,96,fall)],ank1,8,shade(A.bottom,.75));r(ank1[0]-4,96,11,3,A.shoes);
    limb(ah,[mix(x-4,x-6,fall),mix(87,93,fall)],ank2,8,A.bottom);r(ank2[0]-3,96,11,3,A.shoes);
    limb(bh,bk1,[mix(x+7,x+37,fall),98],7,shade(B.bottom,.8));r(mix(x+5,x+34,fall),96,9,3,B.shoes);
    limb(bh,bk2,[mix(x+19,x+43,fall),98],7,B.bottom);r(mix(x+17,x+40,fall),96,9,3,B.shoes);
    beam(b,ah,as,15,A.top);beam(b,bh,bs,13,B.top);
    // Heads and arms overlap only at the embrace; the woman's eyes close as she collapses.
    avatarHead(b,A,ahead[0],ahead[1]);
    const e=sprite(g,bhead[0],bhead[1],-1);if(fall>.3)g.rotate(-.42*fall);avatarHead(b,B,0,0);if(fall>.3)r(2,-2,4,2,B.skin);if(fall>.3)r(2,-1,3,1,'#8d6958');e();
    limb(bs,[mix(x-3,x+9,fall),mix(67,90,fall)],[mix(x-17,x+13,fall),mix(64,97,fall)],5,shade(B.top,.83));d(mix(x-17,x+13,fall),mix(64,97,fall),2,B.skin);
    limb(as,[mix(x+3,x+5,fall),mix(70,88,fall)],[mix(x+16,x+17,fall),mix(66,85,fall)],6,shade(A.top,.84));d(mix(x+16,x+17,fall),mix(66,85,fall),2,A.skin);
    limb(as,[mix(x+6,x-2,fall),mix(62,83,fall)],[mix(x+13,x-13,fall),mix(58,79,fall)],6,A.top);d(mix(x+13,x-13,fall),mix(58,79,fall),2,A.skin);
    if(fall<.45)r(x+11,59,3,1,'#70bb89');
  }

  const artists = [track, mars, jets, peak, ocean, drive, walkHome, forest, skate, cycle, sail, train, moon, oceanLiner, timeTravel, blackHole, dinosaurEscape, spaceStation, championSteps, vaultHeist, stockRace, volcanoQuest, webSwing, desertCountdown, formulaRace, snowboard, cherryBlossom, campfire, fishing, againstTime]
  const endings = ['Across the finish line', 'First contact on Mars', 'Sunset toast', 'Flag raised at the summit', 'Treasure unlocked', 'Confetti at the finish', 'Home for the night', 'Trail completed', 'Skatepark finish', 'Finish line reached', 'Safely at harbour', 'Arrived at the station', 'Moon mission complete', 'Iceberg impact', '88 mph — time jump', 'Beyond the event horizon', 'Through the park gates', 'Space station destroyed', 'Champion at the summit', 'Objective recovered', 'Race won', 'Ring returned to the fire', 'Rooftop reached', 'Countdown complete', 'Checkered flag', 'Backflip landed', 'In full bloom', 'Campfire lit', 'Catch of the day', 'Time ran out']
  function draw(canvas, theme, progress, time = 0, finale = 0, avatar, caught) {
    const g = canvas?.getContext?.('2d');if (!g) return
    artists[theme]?.(brush(g),progress,time,finale,normalizeAvatar(avatar),caught)
  }
  return {width,height,endings,draw,avatarDefaults,avatarChoices,normalizeAvatar,preview,fishingCatch,fishName: id => fish[id]?.name}
})()
