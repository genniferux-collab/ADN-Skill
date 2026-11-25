export function navigateHorizontalTabs(event,onSelect){
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  const tabs=Array.from(event.currentTarget.closest('[role="tablist"]').querySelectorAll('[role="tab"]'));
  const current=tabs.indexOf(event.currentTarget);
  const destination={
    ArrowLeft:(current+tabs.length-1)%tabs.length,
    ArrowRight:(current+1)%tabs.length,
    Home:0,
    End:tabs.length-1,
  }[event.key];
  event.preventDefault();
  if(destination===current)return;
  onSelect(destination);
  tabs[destination].focus();
}
