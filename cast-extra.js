// Additional original A.E.G.I.S. character sheets.
function extraPortrait(id){const i=id-7,faceX=[150,540,930,1280][i];return '<div class="portrait cast-portrait extra-portrait" role="img" aria-label="'+agents[id].n+'" style="--cast-image:url(assets/cast/extra-'+castStyle+'.webp);--body-size:400% 100%;--body-pos:'+(i*100/3)+'% 0%;--face-size:960% 640%;--face-pos:'+(faceX/(1536-160)*100)+'% 0%"></div>'}
function extraSprite(id){return id<7?'':'--extra-walker:url(assets/cast/extra-walk-cycle.webp);--extra-col:'+((id-7)*100/3)+'%'}
