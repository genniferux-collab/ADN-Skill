import WelcomeGuide from "../../event-framework/welcome.jsx";

const assetRoot="./assets/uploads/pixso-ai-welcome/";
const defaultLogos=[`${assetRoot}brand.svg`,`${assetRoot}brand-light.svg`];

export default function WelcomeHome({config,onChoose}){
  const {agent,scenarios}=config;
  const cards=scenarios.map(scenario=>{
    const iconSrc=`${assetRoot}${scenario.icon}.svg`;
    return {...scenario,iconSrc,lightIconSrc:scenario.icon==='scenario-query'?undefined:iconSrc};
  });
  return <WelcomeGuide
    scenarios={cards}
    description={agent.welcomeDescription}
    sceneLabel={agent.sceneLabel}
    logoSrc={defaultLogos.includes(agent.welcomeLogo)?undefined:agent.welcomeLogo}
    brandName={agent.welcomeName}
    onChoose={onChoose}
  />;
}
