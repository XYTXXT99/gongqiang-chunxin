// Shared by the game module and the classic service worker. Keep their
// required icon lists identical even when a worker upgrades in the background.
globalThis.chunxinSkins=(()=>{
  const themeNames = ['玉兰朱砂','青瓷听雨','玄夜鎏金']
  const skinParts = {main:'04_主按钮_素',sub:'05_副按钮_素',plate:'03_姓名牌_素',flower:'15_花饰',rule:'11_分隔纹样',
    back:'18_返回',close:'19_关闭',arrow:'20_翻页',save:'28_存档',book:'25_卷宗',gear:'29_设置',
    pin:'39_地图签',person:'24_人物',hall:'22_宫殿',fan:'21_团扇',filled:'38_行动点满',empty:'37_行动点空',
    minus:'35_减少',plus:'36_增加',chosen:'33_选定印',tab:'16_页签_素',active:'17_页签选中_素'}
  const skinDir=n=>'assets/ui/0'+(n+1)+'_'+themeNames[n]+'/'
  const paths=themeNames.flatMap((_,i)=>Object.values(skinParts).map(part=>skinDir(i)+part+'.svg'))
  return {themeNames,skinParts,skinDir,paths}
})()
