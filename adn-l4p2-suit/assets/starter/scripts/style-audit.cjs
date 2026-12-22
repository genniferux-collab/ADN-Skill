// Scope exceptions to one file, property, value and maximum occurrence count.
function literals(css) {
  const result = {};
  const clean = css.replace(/\/\*[\s\S]*?\*\//g,'').replace(/url\([^)]*\)/gi,'');
  for (const [,property,value] of clean.matchAll(/(?:^|[;{])\s*([\w-]+)\s*:\s*([^;{}]+)/g)) {
    const color = /#[\da-f]{3,8}\b|(?:rgba?|hsla?)\([^)]*\)/gi;
    const sizes = /^(?:font-(?:size|weight)|line-height|border(?:-[\w-]+)?-radius|(?:row-|column-)?gap|(?:padding|margin)(?:-[\w-]+)?)$/;
    const matches = value.match(color) || [];
    if (sizes.test(property)) {
      const units = property === 'font-weight' ? /\b[1-9]00\b|\bbold\b/g : /(?:^|\s)-?(?:\d*\.)?\d+(?:px|rem|em)\b/g;
      matches.push(...(value.match(units) || []));
    }
    for(const literal of matches){
      const key = property+':'+literal.trim();
      result[key] = (result[key] || 0)+1;
    }
  }
  return result;
}
function audit(file,css,limits) {
  const issues = [];
  for(const [key,count] of Object.entries(literals(css))){
    if(count > (limits[file]?.[key] || 0)) issues.push(file+' '+key+' ×'+count+' 请使用语义 Token 或审核设计例外');
  }
  return issues;
}
module.exports = {audit,literals};
