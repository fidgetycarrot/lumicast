import type { SpindleFrontendContext } from 'lumiverse-spindle-types';
import { assemble, editList, nameFrom, formatWeighted, parseWeighted, splitTags, withQuality, type GelbooruTest, type Proposal, type RefineRound, type Refinement, type Scope, type Snapshot, type StudioCharacter, type Translation, type VerifiedTag } from './contracts';
import { removeConflicts } from './engine';
import type { CardRead, CastMember, CastRead, CastSaved } from './cast';
import type { IntroCard } from './intro';
import type { GroupPicture } from './group';
import { uuid } from './safe-id';

export function createRpc(ctx: Pick<SpindleFrontendContext,'sendToBackend'|'onBackendMessage'>, timeout=250_000) {
  let closed=false;
  const pending=new Map<string,{resolve(value:unknown):void;reject(e:Error):void;timer:ReturnType<typeof setTimeout>;progress?:(stage:string)=>void}>();
  const off=ctx.onBackendMessage(value=> {
    const r=value as {type?:string;id?:string;result?:unknown;error?:string;stage?:unknown};
    if (r?.type === 'lumicast:progress' && r.id && typeof r.stage === 'string') {pending.get(r.id)?.progress?.(r.stage.slice(0,200));return;}
    if (!r || r.type !== 'lumicast:response' || !r.id) return;
    const p=pending.get(r.id);if(!p)return;
    clearTimeout(p.timer);pending.delete(r.id);
    if(r.error)p.reject(new Error(r.error));else p.resolve(r.result);
  });
  return {
    request<T>(action:string,input?:unknown,progress?:(stage:string)=>void):Promise<T> {
      if(closed)return Promise.reject(new Error('LumiCast is closed.'));
      const id=uuid();
      return new Promise((resolve,reject)=> {
        const timer=setTimeout(()=>{pending.delete(id);reject(new Error('Lumiverse did not respond in time. Your edits are preserved.'));},timeout);
        pending.set(id,{resolve:v=>resolve(v as T),reject,timer,progress});
        try{ctx.sendToBackend({type:'lumicast:request',id,action,input});}catch(e){clearTimeout(timer);pending.delete(id);reject(e);}
      });
    },
    destroy(){closed=true;off();for(const p of pending.values()){clearTimeout(p.timer);p.reject(new Error('LumiCast closed.'));}pending.clear();},
  };
}
/** Tags that already give the figure a pose. */
const POSE=/^(?:standing|sitting|seiza|kneeling|lying|squatting|crouching|on_back|on_stomach|on_side|walking|running|jumping|all_fours|leaning_\w+|bent_over|reclining|straddling|arms_up)$/;
function el<K extends keyof HTMLElementTagNameMap>(tag:K,content?:string) {
  const n=document.createElement(tag);if(content!==undefined)n.textContent=content;return n;
}
function option(label:string,value:string){const n=el('option',label);n.value=value;return n;}
function field(label:string,input:HTMLElement,hint?:string) {
  const wrapper=el('label');wrapper.className='lc-field';wrapper.append(el('span',label),input);
  if(hint)wrapper.append(el('small',hint));return wrapper;
}
const STYLES=`.lc-app{box-sizing:border-box;font:14px/1.55 system-ui,sans-serif;color:var(--lumiverse-text,#eee);padding:24px;max-width:860px;margin:auto}.lc-app *{box-sizing:border-box}.lc-app h1{font-size:32px;letter-spacing:-1px;margin:2px 0}.lc-app h2{font-size:18px;margin:0 0 12px}.lc-app p{margin:8px 0}.lc-kicker{color:#d4b7ff;font-size:11px;letter-spacing:2px;text-transform:uppercase}.lc-muted,.lc-app small{color:var(--lumiverse-text-muted,#b4adc1);font-size:12px}.lc-card{border:1px solid #81708e55;background:#83709c0a;border-radius:16px;padding:18px;margin-top:18px}.lc-field{display:flex;flex-direction:column;gap:7px;margin:12px 0}.lc-field>span{font-size:13px;font-weight:600}.lc-app textarea,.lc-app input,.lc-app select{width:100%;border:1px solid #9484a566;border-radius:9px;background:var(--lumiverse-bg,#211c29);color:inherit;padding:11px;font:inherit}.lc-app textarea{resize:vertical;min-height:95px;line-height:1.55}.lc-app button{border:1px solid #a18caf66;border-radius:9px;padding:9px 15px;background:#8b719025;color:inherit;font:inherit;cursor:pointer}.lc-app button.lc-primary{background:#d0adf3;color:#261733;border-color:#d0adf3;font-weight:650}.lc-app button:disabled{opacity:.45;cursor:default}.lc-app :focus-visible{outline:2px solid #d0adf3;outline-offset:3px}.lc-row{display:flex;flex-wrap:wrap;gap:9px;align-items:center}.lc-status{padding:10px 0;white-space:pre-wrap;min-height:45px;position:sticky;top:0;z-index:2;background:var(--lumiverse-bg,#17131d);border-bottom:1px solid #81708e33}.lc-head{display:flex;justify-content:space-between;align-items:center;gap:8px}.lc-head>span{font-size:13px;font-weight:600}.lc-app button.lc-mini{padding:3px 11px;font-size:12px}.lc-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:14px 0 6px;border-bottom:1px solid #a18caf44;padding-bottom:8px}.lc-app .lc-tab{border-radius:9px 9px 0 0;background:transparent;border-color:transparent;opacity:.75}.lc-app .lc-tab-on{background:#d0adf3;color:#261733;font-weight:650;opacity:1}.lc-app{display:flex;flex-direction:column}.lc-app[data-show]>[data-tab]{display:none}.lc-app[data-show="start"]>[data-tab="start"],.lc-app[data-show="character"]>[data-tab="character"],.lc-app[data-show="pictures"]>[data-tab="pictures"],.lc-app[data-show="setup"]>[data-tab="setup"]{display:revert}.lc-working{margin:6px 0;font-weight:600}.lc-lead{margin:10px 0 14px;opacity:.85}.lc-status[data-error=true]{color:#ffa7a7}.lc-app summary{cursor:pointer;font-weight:600}.lc-app a{color:#d4b7ff}.lc-studio{background:#d0adf31a;border-radius:0 10px 10px 0}.lc-studio p{margin:0 0 8px}.lc-gaps,.lc-news,.lc-studio{border-left:3px solid #d0adf3;padding:6px 12px;margin:10px 0}.lc-gaps .lc-row{margin-top:8px}.lc-gaps input{flex:1;min-width:180px}.lc-sub{margin-top:14px}.lc-sub>summary{font-weight:600}.lc-gaps ul{margin:6px 0;padding-left:18px}.lc-proposal{display:flex;gap:9px;align-items:flex-start;padding:8px 0;border-bottom:1px solid #81708e33}.lc-proposal input{width:auto;margin-top:4px}.lc-proposal small{display:block}.lc-provenance{overflow-wrap:anywhere;padding:9px 0;border-bottom:1px solid #81708e33}.lc-provenance blockquote{margin:4px 0 0;padding-left:12px;border-left:2px solid #8b7190;font-size:12px}.lc-app [hidden]{display:none!important}@media(max-width:450px){.lc-app{padding:14px}.lc-card{padding:13px}}`;

export function setup(ctx:SpindleFrontendContext,options:{studioPollMs?:number}={}) {
  let closed=false,busy=false,verified=false,edited=false,fromStudio=false,result:Translation|null=null,revision=0;
  let pending:Proposal[]=[];
  // Refine's memory for the current character: kept until the description changes or Start over.
  let rounds:RefineRound[]=[];let roundFeedback='';let translatedFrom='';
  // Each Refine mode keeps its own earlier rounds; `rounds` is the shown mode's list.
  const roundsBy:Record<string,RefineRound[]>={anima:[],moss:[]};let pendingMode='anima';
  const forgetRounds=()=>{roundsBy.anima=[];roundsBy.moss=[];rounds=[];};
  const rpc=createRpc(ctx);
  const tab=ctx.ui.registerDrawerTab({id:'translator',title:'LumiCast',shortName:'LumiCast',description:'Turn a written appearance into an Anima prompt',keywords:['anima','booru','prompt','translator'],iconSvg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M8 3H4v18h4M16 3h4v18h-4M9 8l3-3 3 3M9 16l3 3 3-3M12 5v14"/></svg>'});
    const removeStyle=ctx.dom.addStyle(STYLES);
  const app=el('div');app.className='lc-app';tab.root.append(app);
  const named=<T extends HTMLElement>(node:T,name:string)=>{node.dataset.lc=name;return node;};
  // Open or closed sections stay the way the user left them. Browser storage is a convenience and may be unavailable.
  const remembered=(box:HTMLDetailsElement,name:string)=>{
    // A section the user has opened or closed stays that way; one never touched keeps the state it was built with.
    try{const kept=localStorage.getItem(`lumicast.open.${name}`);if(kept!==null)box.open=kept==='1';}catch{/* as built */}
    box.addEventListener('toggle',()=>{try{localStorage.setItem(`lumicast.open.${name}`,box.open?'1':'0');}catch{/* not kept */}});
    return box;
  };
  const tabs:{id:string;tab:HTMLButtonElement}[]=[];
  const intro=el('header');const kicker=el('div','CHARACTERS FOR LUMI STUDIO');kicker.className='lc-kicker';
  intro.append(kicker,el('h1','LumiCast'),el('p','Bring a character in, get how they look right, then make pictures of them. Work left to right through the tabs.'));
  const status=el('div');status.className='lc-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');

  // ── Settings: only what connects LumiCast to other services ──
  const settings=el('details');settings.className='lc-card';settings.append(el('summary','Connection & tag services'));
  const connection=el('select');connection.setAttribute('aria-label','Generative connection');
  const castConnection=el('select');castConnection.setAttribute('aria-label','Model for [ooc] replies');
  const thinking=el('select');thinking.setAttribute('aria-label','Model thinking');
  for(const [value,label] of [['light','Light (recommended)'],['off','Off (fastest)'],['inherit','Same as this connection in Lumiverse']]){const o=el('option',label);o.value=value;thinking.append(o);}
  const gelUser=el('input');gelUser.inputMode='numeric';gelUser.autocomplete='off';
  const gelKey=el('input');gelKey.type='password';gelKey.autocomplete='off';gelKey.placeholder='Leave blank to keep saved key';
  const clearKey=el('input');clearKey.type='checkbox';clearKey.style.width='auto';
  const clearLabel=el('label',' Clear saved Gelbooru key');clearLabel.prepend(clearKey);
  const save=button('Save settings',async()=> {
    await rpc.request('save',{connectionId:connection.value,castConnectionId:castConnection.value,thinking:thinking.value,gelUser:gelUser.value,gelKey:gelKey.value,clearGelKey:clearKey.checked});
    gelKey.value='';clearKey.checked=false;await refresh();notify('Settings saved.');
  });
  const refreshButton=button('Refresh connections',refresh);
  const gelResult=el('p');gelResult.className='lc-muted';
  const testGel=button('Test Gelbooru',async()=> {
    const outcome=await rpc.request<GelbooruTest>('testGelbooru',{gelUser:gelUser.value,gelKey:gelKey.value});
    gelResult.textContent=`${outcome.ok?'✓':'✗'} ${outcome.message}`;notify(outcome.ok?'Gelbooru test passed.':'Gelbooru test failed. See the result under the key field.',!outcome.ok);
  });
  const credentialNotice=el('p');credentialNotice.className='lc-muted';
  settings.append(
    field('Generative connection',connection,'Uses the model saved in Lumiverse. Pick a fast text model that follows JSON instructions; Jev, Decisions and embedding models cannot translate.'),
    field('Model for [ooc] replies',castConnection,'Cleans up a story model’s [ooc] answer, or reads a character card, into plain descriptions. A small job, so a stronger model costs little here.'),
    field('Model thinking',thinking,'How long the model thinks before answering. Long thinking is most of the wait and rarely improves tags. If a model refuses to work with thinking off, choose Light.'),
    field('Gelbooru user ID (optional)',gelUser,'The number, not your username. You can also paste Gelbooru’s whole “&api_key=…&user_id=…” line into the key box and leave this empty.'),
    field('Gelbooru API key (optional)',gelKey,'Stored in your extension storage on the Lumiverse server. Never returned to this panel. Sent only to Gelbooru over HTTPS.'),
    clearLabel,credentialNotice,row(testGel),gelResult,row(save,refreshButton));

  // ── From your story: [ooc] replies become Cast lorebook entries ──
  const castCard=card('From your story');
  const castNews=el('p');castNews.className='lc-news';castNews.hidden=true;
  const castList=el('div');
  const castButtons:HTMLButtonElement[]=[];
  const readOoc=button('Use the last [ooc] reply',async()=> {
    const read=await clocked<CastRead>('castRead',{connectionId:connection.value});void loadStories(true);
    castNews.hidden=true;readOoc.className='';
    castList.replaceChildren(el('p',`From your [ooc] message “${read.question.length>120?`${read.question.slice(0,120)}…`:read.question}”. Check each description, then save it.`));
    castButtons.splice(0);listed=[];
    for(const member of read.characters)castList.append(castEntry(member));
    update();
    notify(`${read.characters.length===1?'1 character':`${read.characters.length} characters`} found: ${read.characters.map(c=>c.name).join(', ')}.`);
  });
  // A character card often describes several people; each becomes an entry here, ready for a prompt.
  const readCardNow=async()=> {
    const read=await clocked<CardRead>('cardRead',{connectionId:connection.value});void loadStories(true);
    castList.replaceChildren(el('p',`From the card “${read.card}”. Check each description, then make its prompt.${read.cut?' The card’s lorebooks were too long to read in full, so some entries were left out.':''}`));
    castButtons.splice(0);listed=[];
    for(const member of read.characters)castList.append(castEntry(member,true));
    update();
    notify(`${read.characters.length===1?'1 character':`${read.characters.length} characters`} found: ${read.characters.map(c=>c.main?`${c.name} (main)`:c.name).join(', ')}.`);
  };
  const readCard=button('Get the characters from this card',readCardNow);
  // Everyone listed in From your story, as they now read (names and descriptions can be edited), for the cast picture.
  let listed:{name:()=>string;description:()=>string;main:boolean}[]=[];
  function castEntry(member:CastMember,fromCard=false){
    const box=el('div');box.className='lc-sub';box.dataset.cast=member.name;
    const name=el('input');name.value=member.name;name.maxLength=80;name.autocomplete='off';
    const aliases=el('input');aliases.value=member.aliases.join(', ');aliases.maxLength=300;aliases.autocomplete='off';aliases.placeholder='e.g. the dockmaster, Mare';
    const description=el('textarea');description.value=member.description;description.rows=6;description.maxLength=3000;
    const state=el('small');state.className='lc-muted';
    listed.push({name:()=>name.value.trim(),description:()=>description.value.trim(),main:member.main===true});
    const saveEntry=button('Save to Cast lorebook',async()=> {
      const saved=await rpc.request<CastSaved>('castSave',{name:name.value,aliases:splitTags(aliases.value),description:description.value});
      state.textContent=`${saved.updated?'Updated':'Saved'} in “${saved.book}”${saved.createdBook?', a new lorebook for this chat only':''}.${saved.moved?' The Cast lorebook was taken off the character card and attached to this chat, so it stays with this story.':''} You can delete the [ooc] exchange from the chat now.`;
      notify(`${name.value.trim()} ${saved.updated?'updated':'saved'} in the Cast lorebook.`);
    },true);
    const toPrompt=button('Make the Studio character',async()=> {
      const who=name.value.trim();const text=description.value.trim();
      source.value=text.toLowerCase().startsWith(who.toLowerCase())?text:`${who}\n${text}`;revision++;
      pendingEntry=description;
      await runTranslate();input.scrollIntoView?.({block:'start'});
    });
    // A card already tells the story model what its characters look like, so its entries need no lorebook.
    castButtons.push(...(fromCard?[toPrompt]:[saveEntry,toPrompt]));
    box.append(el('h2',member.main?`${member.name} (the card’s main character)`:member.name),field('Name',name),
      ...(fromCard?[field('Description',description,'Taken from the card. The MOSS description, the outfit and the Anima tags are all built from it; edit anything first.'),row(toPrompt)]
        :[field('Other names',aliases,'Comma separated. Any of these names in the story brings the description into the story model’s context.'),field('Description',description,'Goes into the lorebook as written, and the MOSS description and Anima tags are built from it. Edit anything first.'),row(saveEntry,toPrompt)]),state);
    return box;
  }
  castCard.append(el('p','Playing a story? Bring its characters in. “Get the characters from this card” reads the open chat’s card and lists everyone it describes. “Use the last [ooc] reply” is for someone new in the story: ask the story model about them in a message that starts with [ooc], then press it.'),castNews,row(readOoc,readCard),castList);
  const offOoc=ctx.onBackendMessage(value=>{
    if((value as {type?:string})?.type!=='lumicast:ooc'||closed)return;
    castNews.textContent='Your [ooc] message has a reply.';castNews.hidden=false;readOoc.className='lc-primary';
  });

  // ── 01 Describe ──
  const input=card('Describe a character');
  const source=named(el('textarea'),'source');source.rows=7;source.maxLength=12_000;source.placeholder='Paste the character’s appearance. Narrator voice and scene detail are fine; they are filtered out.';
  const stated=named(el('input'),'stated');stated.maxLength=300;stated.autocomplete='off';stated.placeholder='e.g. femboy, android, green eyes, rose-pink gradient lips';
  // The [ooc] or card entry a translation came from, so a picked face is written back into its description too.
  let pendingEntry:HTMLTextAreaElement|null=null;
  const runTranslate=async()=> {
    if(!source.value.trim())throw new Error('Paste a character description first.');
    const currentRevision=revision;const entry=pendingEntry;pendingEntry=null;
    const next=await clocked<Translation>('translate',{description:source.value,stated:stated.value,connectionId:connection.value,pick:true,context:storyPick.value?storyPick.selectedOptions[0]?.textContent ?? '':'',storyCardId:storyPick.value});
    if(revision!==currentRevision) {notify('The description changed during translation. Translate again to use the new wording.');return;}
    // A face picked for what the description left open becomes part of the description, so it is the same face
    // every time: the next translation reads it as written, and Save to Cast lorebook gives it to the story model.
    const picked=next.added?`Added by LumiCast: ${next.added}`:'';
    if(picked){source.value=`${source.value.trimEnd()}\n\n${picked}`;if(entry&&entry.isConnected&&!/added by lumicast:/i.test(entry.value))entry.value=`${entry.value.trimEnd()}\n\n${picked}`;}
    // Say what a re-run settled, so answering a gap never looks like nothing happened.
    const before=result?result.gaps.map(g=>g.what):[];
    // A new description is a new character, so Refine starts with a clean memory.
    if(source.value!==translatedFrom){forgetRounds();roundFeedback='';translatedFrom=source.value;showRounds();}
    // A description that no longer names the Lumi Studio character is someone else; it must not be sent over them.
    if(studioRef&&studioRef.name&&!source.value.toLowerCase().includes(studioRef.name.toLowerCase())){studioRef=null;studioNews.hidden=true;}
    result=next;fromStudio=false;showSheet();showStandalone();
    const still=next.gaps.map(g=>g.what);const closed=before.filter(w=>!still.includes(w));
    const outcome=before.length?[closed.length?`Pinned down: ${closed.join(', ')}.`:'',still.length?`Still open: ${still.join(', ')}.`:''].filter(Boolean).join(' '):'';
    const secs=(ms:number)=>`${Math.round(ms/1000)} s`;const took=next.timing?`Took ${secs(next.timing.total)}: model ${secs(next.timing.model)}, tag lookups ${secs(next.timing.lookups)}.`:'';
    showTab('character');
    notify([before.length?`Translated again. ${outcome}`:'Translation ready.',picked?'The description left the face open, so LumiCast picked one and added it to the end of the description. Change any of it there and translate again if you like. Save to Cast lorebook so the story uses the same face.':'',took,studioRef?`Press ${sendBack.textContent} to send the new sheet there.`:'',!gelUser.value ? 'Gelbooru is not configured; verified tags use Danbooru.' : '',...next.views.scene.notices].filter(Boolean).join('\n'));
  };
  const translate=button('Translate',runTranslate,true);
  // A character made earlier comes back from Lumi Studio to be tweaked with Refine, then goes back with Fill from LumiCast.
  // Lumi Studio's Tweak in LumiCast sends it; this panel notices and loads it on its own, or asks first when
  // loading would replace work that has not gone anywhere yet.
  const studioNews=el('div');studioNews.className='lc-studio';studioNews.hidden=true;
  const studioText=el('p');const studioButtons=el('div');studioButtons.className='lc-row';studioNews.append(studioText,studioButtons);
  let studioSeen=0;try{studioSeen=Number(localStorage.getItem('lumicast.studio.seen'))||0;}catch{/* remembered for this session only */}
  let studioOffered=0;
  const markSeen=(at:number)=>{studioSeen=Math.max(studioSeen,at||0);try{localStorage.setItem('lumicast.studio.seen',String(studioSeen));}catch{/* session only */}};
  const plain=(label:string,action:()=>void)=>{const b=el('button',label);b.type='button';b.addEventListener('click',action);return b;};
  // The Lumi Studio entry this sheet came from, so the revised sheet can go back to it.
  let studioRef:{id:string;kind:string;sentAt:number;name:string}|null=null;
  const applyStudio=(got:StudioCharacter)=> {
    studioRef={id:got.id,kind:got.kind,sentAt:got.sentAt,name:got.name};storyPick.value='';rolePick.value='';sendBack.textContent=`Update ${got.name||'this character'} in Lumi Studio`;
    for(const key of Object.keys(sheet) as (keyof typeof sheet)[])sheet[key].box.value=got.sheet[key]??'';
    source.value=got.description;stated.value='';statedAgain.value='';revision++;translatedFrom=source.value;
    result=null;fromStudio=true;forgetRounds();roundFeedback='';showRounds();pending=[];proposed.replaceChildren();reply.textContent='';
    tags.value='';prose.value='';prompt.value='';verified=true;edited=false;gapsCard.hidden=true;provenance.replaceChildren();issues.replaceChildren();sourceQuotes.replaceChildren();
    tagState.textContent='This character came from Lumi Studio. Its tags are in the character sheet below.';
    sheetCard.open=true;share();update();
    const minutes=got.sentAt?Math.round((Date.now()-got.sentAt)/60000):null;
    notify([`${got.name||'The character'} loaded from Lumi Studio${minutes===null?'':minutes<1?' (sent just now)':` (sent ${minutes} min ago)`}.`,
      got.description?`The description comes from the lorebook “${got.book}”.`:'No description was found in this chat’s Cast lorebook, so Refine works from the tags alone. Paste one into the description box to help it.',
      `Say what the images get wrong in Refine. When you are done, press ${sendBack.textContent}.`].join('\n'));
    markSeen(got.sentAt);
    studioText.textContent=`${got.name||'The character'} came from Lumi Studio. Its tags are in the Character sheet. Say what the pictures get wrong in Refine, then send the new sheet back.`;
    studioButtons.replaceChildren(sendBack,writeMoss,showTags,hideNews);studioNews.hidden=false;
    // Nothing is written by itself on load: every model call is one the user pressed a button for.
    showTab('character');
  };
  // Replaces the six sheet fields of that saved entry in Lumi Studio, empty ones included. Nothing else in it changes.
  const sendBack=button('Update in Lumi Studio',async()=> {
    if(!studioRef)throw new Error('Load a character from Lumi Studio first.');
    const values=Object.fromEntries((Object.keys(sheet) as (keyof typeof sheet)[]).map(k=>[k,sheet[k].box.value]));
    const done=await rpc.request<{name:string}>('toStudio',{id:studioRef.id,kind:studioRef.kind,sentAt:studioRef.sentAt,sheet:values,story:storyOf()});
    const who=done.name||studioRef.name||'The character';
    studioText.textContent=`${who} is updated in Lumi Studio. Generate a new picture there to check it. You can keep refining and send it again.`;
    notify(`${who} updated in Lumi Studio.${groupTake?' To put the change into your cast picture, open Pictures and press Use the updated looks.':''}`);
  },true);
  // Rewrites the loaded character for MOSS: the Description for MOSS and the outfit as whole garments. The Anima tags stay.
  const writeMoss=button('Write the MOSS description',async()=> {
    const values=Object.fromEntries((Object.keys(sheet) as (keyof typeof sheet)[]).map(k=>[k,sheet[k].box.value]));
    const got=await clocked<{moss:string;outfit:string[];notices:string[]}>('mossify',{connectionId:connection.value,sheet:values,description:source.value});
    sheet.moss.box.value=got.moss;if(got.outfit.length)sheet.outfit.box.value=got.outfit.join(', ');
    sheetCard.open=true;share();
    notify([got.moss||got.outfit.length?'MOSS description and outfit written. Check them in the Character sheet.':'',...got.notices,
      studioRef?`Then press ${sendBack.textContent}.`:''].filter(Boolean).join('\n'));
  });
  const studio=button('Load it',async()=>applyStudio(await rpc.request<StudioCharacter>('fromStudio')),true);
  const notNow=plain('Not now',()=>{markSeen(studioOffered);studioNews.hidden=true;notify('Kept what you have. To load that character later, press Tweak in LumiCast in Lumi Studio again.');});
  const showTags=plain('Show the tags',()=>{sheetCard.open=true;sheetCard.scrollIntoView?.({behavior:'smooth',block:'start'});});
  const hideNews=plain('Hide',()=>{studioNews.hidden=true;});
  /** Work that would be lost: a Refine answer not applied, Refine feedback, an untranslated description, or a translation made here. */
  const hasWork=()=>pending.length>0||!!feedback.value.trim()||(!!source.value.trim()&&source.value!==translatedFrom)||(!!result&&!fromStudio);
  let checkingStudio=false;
  async function checkStudio(){
    if(closed||busy||checkingStudio)return;
    // Only while LumiCast is on screen.
    if(document.visibilityState==='hidden')return;
    if(typeof (app as {checkVisibility?:()=>boolean}).checkVisibility==='function'&&!(app as {checkVisibility:()=>boolean}).checkVisibility())return;
    checkingStudio=true;
    try{
      const waiting=await rpc.request<{sentAt:number;name:string}>('studioWaiting');
      if(closed||busy||!waiting.sentAt||waiting.sentAt<=studioSeen)return;
      if(hasWork()){
        if(studioOffered!==waiting.sentAt){
          studioOffered=waiting.sentAt;
          studioText.textContent=`${waiting.name||'A character'} was sent from Lumi Studio. Loading it replaces what is in LumiCast now.`;
          studioButtons.replaceChildren(studio,notNow);studioNews.hidden=false;
        }
        return;
      }
      busy=true;update();notify('Loading the character from Lumi Studio…');
      try{applyStudio(await rpc.request<StudioCharacter>('fromStudio'));}
      catch(e){markSeen(waiting.sentAt);notify(e instanceof Error?e.message:'Could not load the character from Lumi Studio.',true);}
      finally{busy=false;if(!closed)update();}
    }catch{/* looked again on the next tick */}
    finally{checkingStudio=false;}
  }
  const cancel=el('button','Cancel');cancel.type='button';cancel.hidden=true;cancel.addEventListener('click',()=>{void rpc.request('cancel').then(()=>notify('Cancellation requested.')).catch(e=>notify(e.message,true));});
  input.append(
    field('Character description',source,'Only this description is sent to your selected provider.'),
    field('Known facts (optional)',stated,'Anything you know that the description leaves out or leaves vague: what the character is, an eye colour. Treated as true and translated into the matching tags.'),
    row(translate,cancel));

  // ── 02 Lumi Studio character sheet: the main output ──
  const copyText=async(value:string,what:string)=> {
    if(!value.trim())throw new Error(`There is no ${what} to copy yet.`);
    try{await navigator.clipboard.writeText(value);notify(`${what[0].toUpperCase()+what.slice(1)} copied.`);}catch{notify('Clipboard is unavailable here. Select the text and use your usual Copy shortcut.');}
  };
  // Field names and order match Lumi Studio's character editor so each can be pasted straight across.
  const sheetCard=remembered(Object.assign(el('details'),{open:true}),'sheet');sheetCard.className='lc-card';sheetCard.append(el('summary','Character sheet'));
  sheetCard.append(el('p','One field per box in Lumi Studio’s character editor. In Lumi Studio, open a new reusable character or persona and choose Fill from LumiCast to copy all of them at once, or copy each field below.'));
  const shareState=el('small');shareState.className='lc-muted';sheetCard.append(shareState);
  // Which story (character card) this character belongs to. Lumi Studio files the face under it in its Library and
  // puts it in the cast on that card's first chat. "Not set" sends nothing, so Lumi Studio keeps what it has.
  const storyPick=el('select');storyPick.append(option('Not set','')); 
  const rolePick=el('select');rolePick.append(option('Not set',''),option('Main character','lead'),option('Recurring','regular'),option('Walk-on','minor'));
  const storyState=el('small');storyState.className='lc-muted';
  const loadStories=async(pickCurrent:boolean)=> {
    try {
      const got=await rpc.request<{cards:{id:string;name:string}[];current:string}>('stories',{});
      const keep=storyPick.value;storyPick.replaceChildren(option('Not set',''),...got.cards.map(c=>option(c.name,c.id)));
      storyPick.value=pickCurrent&&got.current&&got.cards.some(c=>c.id===got.current)?got.current:got.cards.some(c=>c.id===keep)?keep:'';
      storyState.textContent='';
    } catch(e){storyState.textContent=`Could not list your character cards: ${e instanceof Error?e.message:'unknown error'}`;}
  };
  const storyOf=()=>storyPick.value?{cardId:storyPick.value,cardName:storyPick.selectedOptions[0]?.textContent ?? '',...(rolePick.value?{role:rolePick.value}:{})}:undefined;
  const storyBox=el('div');storyBox.className='lc-sub';
  storyBox.append(el('h2','Story'),field('Story',storyPick,'The character card this person belongs to. Lumi Studio files them under it and puts them in the cast on that story’s first chat.'),
    field('Role',rolePick,'Main characters come first in Lumi Studio’s Library and cast.'),storyState);
  sheetCard.append(storyBox);
  // Gaps are answered where they are shown: the box mirrors Known facts.
  const gapsBox=el('div');gapsBox.className='lc-gaps';
  const gapsCard=el('section');gapsCard.className='lc-card';gapsCard.hidden=true;gapsCard.append(gapsBox);
  const statedAgain=el('input');statedAgain.maxLength=300;statedAgain.autocomplete='off';statedAgain.placeholder='e.g. short hair, rose-pink gradient lips';statedAgain.setAttribute('aria-label','Known facts');
  const again=button('Translate again',runTranslate);
  const sheetField=(label:string,key:'countTag'|'subject'|'always'|'appearance'|'outfit'|'anatomy'|'moss'|'attitude',hint:string,long=false)=> {
    const box=long?el('textarea'):el('input');if(long)(box as HTMLTextAreaElement).rows=3;box.dataset.sheet=key;
    // The copy button sits on the label's line, so five fields do not become ten rows.
    box.addEventListener('input',()=>share());
    const copyField=button('Copy',()=>copyText(box.value,label.toLowerCase()));copyField.className='lc-mini';copyField.setAttribute('aria-label',`Copy ${label.toLowerCase()}`);
    const head=el('div');head.className='lc-head';head.append(el('span',label),copyField);
    const wrapper=el('div');wrapper.className='lc-field';box.setAttribute('aria-label',label);wrapper.append(head,box,el('small',hint));
    sheetCard.append(wrapper);
    return {box,copyField};
  };
  const sheet={
    countTag:sheetField('Count tag','countTag','Lumi Studio keeps the count in its own field.'),
    subject:sheetField('Stable subject phrase','subject','Lumi Studio builds its own sentence around this.'),
    always:sheetField('Always include','always','The type tags that define the character.'),
    appearance:sheetField('Permanent appearance tags','appearance','Verified tags first, then short phrases for what no tag says.',true),
    outfit:sheetField('Default outfit tags','outfit','Clothing from the description, one whole garment per item, which suits both Anima and MOSS. Leave it out for a character whose clothes change with the story.',true),
    anatomy:sheetField('Conditional visible anatomy','anatomy','Explicit anatomy, kept out of the permanent tags so it never appears in scenes that do not show it. Set its rule in Lumi Studio.',true),
    moss:sheetField('Description for MOSS (plain English)','moss','Face and body only, in plain words, with nothing explicit, since NanoGPT refuses NSFW. MOSS presets in Lumi Studio use it word for word; Anima ignores it.',true),
    attitude:sheetField('Attitude','attitude','A few plain words for how the character comes across, like “teasing, confident”. For Lumi Studio, to choose expressions and poses; it is not pasted into the prompt.'),
  };
  const provenance=el('div');const issues=el('div');const sourceQuotes=el('div');
  const evidence=named(el('details'),'sources');evidence.className='lc-sub';evidence.append(el('summary','Where each tag came from'),provenance,issues,sourceQuotes);
  sheetCard.append(evidence);
  // The description already translated goes to the Cast lorebook as it is: no model call.
  const loreState=el('small');loreState.className='lc-muted';
  const saveLoaded=button('Save to Cast lorebook',async()=> {
    const who=characterName();let text=source.value.trim();
    if(!text)throw new Error('There is no description to save. Put one in “Describe a character” first.');
    if(!who)throw new Error('LumiCast could not tell the character’s name. Start the description with it, then try again.');
    if(text.split('\n')[0].trim().toLowerCase()===who.toLowerCase())text=text.split('\n').slice(1).join('\n').trim();
    const saved=await rpc.request<CastSaved>('castSave',{name:who,aliases:[],description:text});
    loreState.textContent=`${saved.updated?'Updated':'Saved'} ${who} in “${saved.book}”${saved.createdBook?', a new lorebook for this chat only':''}. No model call.`;
    notify(`${who} ${saved.updated?'updated':'saved'} in the Cast lorebook.`);
  });
  const loreBox=el('div');loreBox.className='lc-sub';
  loreBox.append(el('h2','Cast lorebook'),el('p','Saves the description from “Describe a character” to this chat’s Cast lorebook, so the story model keeps the character’s looks. No model call.'),row(saveLoaded),loreState);
  sheetCard.append(loreBox);

  // ── 03 Refine, with the notes it learns from ──
  const refine=card('Refine: fix what the pictures get wrong');
  const feedback=named(el('textarea'),'feedback');feedback.rows=3;feedback.maxLength=2000;feedback.placeholder='Generate an image, then say what came out wrong: “reads too masculine”, “eyes came out blue”, “no visible seams”.';
  const reply=el('p');const proposed=el('div');
  const said=(p:Proposal)=>{const tag=p.tag?formatWeighted({name:p.tag,weight:p.weight===1?undefined:p.weight},true):'';return p.kind==='add'?`add ${tag}`:p.kind==='remove'?`remove ${tag}`:p.kind==='weight'?(p.weight===1?`clear the weight on ${tag}`:`weight ${tag}`):p.kind==='phrase'?`add phrase “${p.text}”`:p.kind==='moss'?(p.text?`new MOSS description: ${p.text.slice(0,160)}`:'empty the MOSS description'):p.kind==='garment-add'?`add “${p.text}”`:p.kind==='garment-remove'?`remove “${p.text}”`:p.kind==='garment-change'?`change “${p.from}” to “${p.text}”`:'new caption';};
  // Which picture model the feedback is about. MOSS works on the MOSS description and outfit wording; Anima on tags.
  const refineMode=el('select');refineMode.setAttribute('aria-label','Fixing pictures from');refineMode.append(option('Tags (Anima, NovelAI)','anima'),option('MOSS','moss'));
  try{refineMode.value=localStorage.getItem('lumicast.refine')==='moss'?'moss':'anima';}catch{refineMode.value='anima';}
  rounds=roundsBy[refineMode.value];
  refineMode.addEventListener('change',()=>{closeRound([]);roundsBy[refineMode.value==='moss'?'anima':'moss']=rounds;rounds=roundsBy[refineMode.value];showRounds();pending=[];proposed.replaceChildren();reply.textContent='';roundFeedback='';try{localStorage.setItem('lumicast.refine',refineMode.value);}catch{/* not kept */}update();notify(refineMode.value==='moss'?'Refine now fixes MOSS pictures: it changes the MOSS description and outfit wording.':'Refine now fixes tag pictures (Anima, NovelAI): it changes the sheet’s tags, weights and short phrases.');});
  const historyList=el('ol');const historyBox=el('details');historyBox.className='lc-sub';historyBox.hidden=true;
  const startOver=button('Start over',()=>{rounds=[];roundsBy[refineMode.value]=rounds;showRounds();notify('Refine has forgotten the earlier rounds for this character.');});startOver.className='lc-mini';
  historyBox.append(el('summary','Earlier rounds'),el('small','Refine remembers these while you work on this character, so it does not repeat itself.'),historyList,startOver);
  function showRounds(){
    historyList.replaceChildren();historyBox.hidden=!rounds.length;
    historyBox.querySelector('summary')!.textContent=`Earlier rounds (${rounds.length})`;
    for(const r of rounds){const item=el('li',`“${r.feedback}”`);if(r.applied.length)item.append(el('small',` Used: ${r.applied.join('; ')}.`));if(r.declined.length)item.append(el('small',` Skipped: ${r.declined.join('; ')}.`));historyList.append(item);}
  }
  // Suggestions left unapplied when a new round starts count as turned down.
  const closeRound=(applied:Proposal[])=>{
    if(!roundFeedback)return;
    rounds.push({feedback:roundFeedback,applied:applied.map(said),declined:pending.filter(p=>!applied.includes(p)).map(said)});
    rounds=rounds.slice(-8);roundsBy[pendingMode]=rounds;roundFeedback='';showRounds();
  };
  // Refine sees every tag in use, from the Anima prompt and the sheet, once each.
  const inUse=()=>{const seen=new Set<string>();return [...splitTags(tags.value),...sheetEntries()].filter(v=>{const k=v.replace(/^\((.+?):[\d.]+\)$/,'$1').trim().toLowerCase().replace(/[\s_]+/g,' ');if(seen.has(k))return false;seen.add(k);return true;});};
  const sheetEntries=()=>[sheet.countTag.box.value,...splitTags(sheet.always.box.value),...splitTags(sheet.appearance.box.value),...splitTags(sheet.outfit.box.value),...splitTags(sheet.anatomy.box.value)].map(v=>v.trim()).filter(Boolean);
  const suggest=button('Suggest changes',async()=> {
    const moss=refineMode.value==='moss';
    const entries=inUse();
    if(moss?!sheet.moss.box.value.trim()&&!sheet.outfit.box.value.trim():!entries.length)throw new Error(moss?'There is no MOSS description or outfit yet. Translate the character first, or write the MOSS description.':'Translate a character first.');
    if(!feedback.value.trim())throw new Error('Say what the image got wrong first.');
    closeRound([]);pendingMode=refineMode.value;
    const next=moss
      ?await clocked<Refinement>('refineMoss',{connectionId:connection.value,moss:sheet.moss.box.value,outfit:splitTags(sheet.outfit.box.value),feedback:feedback.value,description:source.value,stated:stated.value,history:rounds})
      :await clocked<Refinement>('refine',{connectionId:connection.value,tags:entries,caption:prose.value,feedback:feedback.value,description:source.value,stated:stated.value,locked:splitTags(sheet.always.box.value),history:rounds});
    roundFeedback=feedback.value.trim().slice(0,600);pending=next.proposals;reply.textContent=next.reply;proposed.replaceChildren();
    pending.forEach((p,i)=> {
      const line=el('label');line.className='lc-proposal';const box=el('input');box.type='checkbox';box.checked=true;box.dataset.index=String(i);
      const shown=p.tag?formatWeighted({name:p.tag,weight:p.weight===1?undefined:p.weight},true):'';
      const what=p.kind==='add'?`Add ${shown}`:p.kind==='remove'?`Remove ${shown}`:p.kind==='weight'?(p.weight===1?`Clear the weight on ${shown}`:`Weight ${shown}`):p.kind==='phrase'?`Add “${p.text}” to the appearance`:p.kind==='moss'?(p.text?'Replace the MOSS description':'Empty the MOSS description'):p.kind==='garment-add'?`Add “${p.text}” to the outfit`:p.kind==='garment-remove'?`Remove “${p.text}” from the outfit`:p.kind==='garment-change'?`Change “${p.from}” to “${p.text}”`:'Replace the standalone detail';
      const body=el('span');body.append(el('strong',what),document.createTextNode(p.why?` — ${p.why}`:''));
      if(p.kind==='caption')body.append(el('blockquote',p.caption));
      if(p.kind==='moss'&&p.text)body.append(el('blockquote',p.text));
      if(p.definition)body.append(el('small',` Danbooru: ${p.definition}`));
      line.append(box,body);proposed.append(line);
    });
    notify([pending.length?'Suggestions ready. Untick any you do not want, then apply.':'No changes were suggested.',...next.notices].join('\n'));update();
  },true);
  const apply=button('Apply selected',()=> {
    const chosen=Array.from(proposed.querySelectorAll('input')).filter(b=>b.checked).map(b=>pending[Number(b.dataset.index)]);
    if(!chosen.length)throw new Error('Tick at least one suggestion.');
    closeRound(chosen);
    if(pendingMode==='moss'){
      let items=splitTags(sheet.outfit.box.value);const same=(a:string,b:string)=>a.trim().toLowerCase()===b.trim().toLowerCase();
      for(const p of chosen){
        if(p.kind==='moss')sheet.moss.box.value=p.text??'';
        if(p.kind==='garment-remove')items=items.filter(i=>!same(i,p.text!));
        if(p.kind==='garment-change')items=items.map(i=>same(i,p.from!)?p.text!:i);
        if(p.kind==='garment-add'&&!items.some(i=>same(i,p.text!)))items.push(p.text!);
      }
      sheet.outfit.box.value=items.join(', ');
      pending=[];proposed.replaceChildren();feedback.value='';sheetCard.open=true;share();
      notify(studioRef?`Changes applied to the MOSS description and outfit. Press ${sendBack.textContent} to save them there.`:'Changes applied to the MOSS description and outfit. In Lumi Studio, choose Fill from LumiCast on this character, then save.');
      return;
    }
    const COUNT=/^1(?:girl|boy|other)$/;
    // The count tag has its own box in Lumi Studio, so a count change goes there and nowhere else.
    for(const p of chosen)if(p.tag&&COUNT.test(p.tag)){if(p.kind==='add')sheet.countTag.box.value=p.tag;if(p.kind==='remove'&&sheet.countTag.box.value.trim()===p.tag)sheet.countTag.box.value='';}
    const changes=chosen.filter(p=>!p.tag||!COUNT.test(p.tag));
    sheet.always.box.value=editList(sheet.always.box.value,changes);sheet.outfit.box.value=editList(sheet.outfit.box.value,changes);sheet.anatomy.box.value=editList(sheet.anatomy.box.value,changes);
    // A new tag lands in the appearance field for you to move if it is clothing.
    const elsewhere=new Set([...splitTags(sheet.always.box.value),...splitTags(sheet.outfit.box.value),...splitTags(sheet.anatomy.box.value)].map(v=>v.replace(/^\((.+?):[\d.]+\)$/,'$1').trim().toLowerCase().replace(/_/g,' ')));
    sheet.appearance.box.value=editList(sheet.appearance.box.value,changes.filter(p=>p.tag&&(p.kind!=='add'||!elsewhere.has(p.tag.replace(/_/g,' ')))),true);
    // A phrase goes to the end of the appearance field, where LumiCast keeps what no tag says.
    for(const p of chosen)if(p.kind==='phrase'&&p.text&&!splitTags(sheet.appearance.box.value).some(v=>v.trim().toLowerCase()===p.text))sheet.appearance.box.value=[...splitTags(sheet.appearance.box.value),p.text].join(', ');
    // The standalone prompt gets every change that names one of its tags, the count included; a change to a
    // sheet-only phrase has nothing to change there.
    if(fromStudio){pending=[];proposed.replaceChildren();feedback.value='';share();notify(studioRef?`Changes applied to the character sheet. Press ${sendBack.textContent} to save them there.`:'Changes applied to the character sheet.');return;}
    let list=splitTags(tags.value).map(parseWeighted);const before=tags.value;const captionBefore=prose.value;
    for(const p of chosen) {
      if(p.tag&&COUNT.test(p.tag)&&p.kind==='add'){list=list.filter(t=>!COUNT.test(t.name));list.unshift({name:p.tag});continue;}
      if(p.kind==='remove')list=list.filter(t=>t.name!==p.tag);
      if(p.kind==='weight')list=list.map(t=>t.name===p.tag?(p.weight===1?{name:t.name}:{name:t.name,weight:p.weight}):t);
      if(p.kind==='add'&&!list.some(t=>t.name===p.tag))list.push({name:p.tag!,weight:p.weight});
      if(p.kind==='caption')prose.value=p.caption!;
    }
    tags.value=list.map(t=>formatWeighted(t)).join(', ');edited=true;
    const rebuilt=verified||!tags.value.trim();
    if(rebuilt)prompt.value=built(list,prose.value);
    pending=[];proposed.replaceChildren();feedback.value='';share();
    const standalone=tags.value!==before||prose.value!==captionBefore;
    notify(standalone&&!rebuilt?'Changes applied to the tags and the character sheet, but the prompt was not rebuilt because the tags had unverified hand edits. Press Verify edited tags, then Rebuild.':standalone?'Changes applied to the Anima prompt and the character sheet. Copy the prompt and generate again.':'Changes applied to the character sheet. None of them touched a tag or the caption in the Anima prompt.');
  });
  const notes=named(el('textarea'),'notes');notes.rows=4;notes.maxLength=2000;notes.placeholder='e.g. Femboys: weight trap at 1.4. Androids: add visible panel seams at the shoulders and concealed joints.';
  const saveNotes=button('Save notes',async()=>{await rpc.request('saveNotes',{notes:notes.value});notify('Notes saved. They apply from the next translation or refinement.');});
  const notesBox=el('details');notesBox.className='lc-sub';notesBox.append(el('summary','Your notes'),field('What you have learned works',notes,'In your own words. Saved, and read on every translation and refinement. Say which model a note is for (“MOSS: …”, “Anima: …”). A weight is only ever applied when a note gives the number.'),saveNotes);
  refine.append(field('Fixing pictures from',refineMode,'Tags changes the Lumi Studio sheet’s tags, weights and short phrases, for Anima or NovelAI. MOSS changes the MOSS description and the outfit wording. Neither touches the other.'),historyBox,field('What did the image get wrong?',feedback,'LumiCast cannot see the image. It works from what you say here, your description, your notes and the character sheet.'),row(suggest),reply,proposed,row(apply),notesBox);

  // ── Standalone prompt: for use without Lumi Studio ──
  const output=card('Copy a character for other apps');
  // NovelAI writes weights as 1.3::tag ::, Anima and SwarmUI as (tag:1.3). Remembered per browser.
  const weightsFor=el('select');weightsFor.append(option('NovelAI','nai'),option('Anima or SwarmUI','anima'));
  try{if(localStorage.getItem('lumicast.target')==='anima')weightsFor.value='anima';}catch{/* default */}
  const quality=named(el('input'),'quality');quality.maxLength=600;quality.autocomplete='off';quality.placeholder='e.g. masterpiece, best quality, score_9, newest, safe';
  const saveQuality=button('Save',async()=>{await rpc.request('savePrefs',{quality:quality.value});if(result&&verified)prompt.value=built(splitTags(tags.value),prose.value);notify('Quality tags saved. They go in front of every Anima prompt.');});saveQuality.className='lc-mini';
  // Remembered per browser: whether the Anima prompt carries a caption at all.
  const captionMode=el('select');captionMode.append(option('Tags and a short caption','short'),option('Tags only, no caption','none'));
  try{if(localStorage.getItem('lumicast.caption')==='none')captionMode.value='none';}catch{/* default */}
  const scope=el('select');scope.append(option('Character only — body, hair and face','character'),option('Character and outfit','outfit'),option('Everything — outfit, pose, expression and scene','scene'));
  // A picture of the character alone, with no clothes or pose, tends to come out cropped; the outfit is the default.
  scope.value='outfit';
  const tags=named(el('textarea'),'tags');tags.rows=3;tags.maxLength=4000;tags.placeholder='Verified booru tags appear here';
  const prose=named(el('textarea'),'prose');prose.rows=6;prose.maxLength=16_000;prose.placeholder='A short caption for what the tags cannot say';
  const tagState=el('p','Translate to verify tags.');tagState.className='lc-muted';
  const verify=button('Verify edited tags',async()=> {
    const entered=splitTags(tags.value).map(parseWeighted);
    const checks=await rpc.request<{requested:string;tag:VerifiedTag|null}[]>('verify',{names:entered.map(t=>t.name)});
    const missing=checks.filter(r=>!r.tag).map(r=>r.requested);
    if(missing.length)throw new Error(`Unverified tags: ${missing.join(', ')}. Remove them or describe them in prose.`);
    const compatible=removeConflicts(checks.map(r=>({...r.tag!,evidence:'',traitId:''})));
    // Weights are the user's own; they follow the tag through alias resolution.
    const weights=new Map(checks.map((c,i)=>[c.tag!.name,entered[i].weight]));
    tags.value=[...new Set(compatible.map(r=>r.name))].map(name=>formatWeighted({name,weight:weights.get(name)})).join(', ');verified=true;
    tagState.textContent='Edited tags exist in the dictionary. Manual edits have not had AI meaning review; check them against your description.';
    notify(compatible.length<checks.length?'Edited tags verified; conflicting tags removed.':'Edited tags verified. Rebuild the prompt when ready.');update();
  });
  // The tags are copied the way Anima reads them: spaces, weights kept.
  const copyTags=button('Copy tags',()=>copyText(assemble(splitTags(tags.value),''),'tags'));
  const copyProse=button('Copy detail',()=>copyText(prose.value,'detail'));
  const prompt=named(el('textarea'),'prompt');prompt.rows=8;prompt.maxLength=24_000;
  const rebuild=button('Rebuild from tags + detail',()=> {
    if(tags.value.trim()&&!verified)throw new Error('Verify edited tags before rebuilding.');
    prompt.value=built(splitTags(tags.value),prose.value);notify('Prompt rebuilt.');
  });
  const copy=button('Copy prompt',async()=> {
    if(!prompt.value.trim())throw new Error('There is no prompt to copy yet.');
    try{await navigator.clipboard.writeText(prompt.value);notify('Prompt copied.');}catch{prompt.focus();prompt.select();notify('Clipboard is unavailable here. The prompt is selected; use your usual Copy shortcut.');}
  },true);
  const qualityHead=el('div');qualityHead.className='lc-head';qualityHead.append(el('span','Your quality tags'),saveQuality);
  const qualityField=el('div');qualityField.className='lc-field';quality.setAttribute('aria-label','Your quality tags');qualityField.append(qualityHead,quality,el('small','Saved, and put in front of every prompt exactly as typed. Not checked against the boorus.'));
  const editBox=remembered(el('details'),'edit');editBox.className='lc-sub';
  editBox.append(el('summary','Edit tags and caption'),
    field('Booru tags — comma separated',tags,'Underscores here; the prompt uses spaces. Add emphasis as (tag:1.4).'),tagState,row(verify,copyTags),
    field('Caption',prose,'Edit freely; nothing the text leaves out is filled in.'),copyProse);
  output.append(
    el('p','The loaded character as one prompt to paste into another app: your quality tags, the tags, then a short caption.'),
    field('Weights for',weightsFor,'NovelAI and Anima write tag weights differently. Pick where you will paste it.'),
    qualityField,
    field('Include',scope,'Just the character, the character with clothes, or everything including pose and place. Switching needs no new translation. For a full-body picture, also pick a tall image size, such as 832×1216.'),
    field('Caption',captionMode,'Turn the caption off if its wording fights your tags. The tags stay the same.'),
    field('Prompt',prompt,'Rebuild applies edits from below and replaces this field. Copy copies exactly what is shown.'),row(copy,rebuild),
    editBox);

  // ── Tag lookup ──
  // ── 05 Intro card: the character in front of their own name, for NovelAI ──
  const introCard=remembered(Object.assign(el('details'),{open:true}),'intro');introCard.className='lc-card';introCard.append(el('summary','Intro card'));
  const introName=el('input');introName.maxLength=20;introName.autocomplete='off';introName.placeholder='First name, or a short nickname';introName.dataset.lc='introName';
  const introAnatomy=el('input');introAnatomy.type='checkbox';
  try{introAnatomy.checked=localStorage.getItem('lumicast.introAnatomy')==='1';}catch{/* not kept */}
  introAnatomy.addEventListener('change',()=>{try{localStorage.setItem('lumicast.introAnatomy',introAnatomy.checked?'1':'0');}catch{/* not kept */}});
  const introAnatomyLabel=el('label');introAnatomyLabel.className='lc-check';introAnatomyLabel.append(introAnatomy,document.createTextNode(' Let anatomy show through clothes (NSFW)'));
  const introPrompt=el('textarea');introPrompt.rows=10;introPrompt.dataset.lc='introPrompt';
  const introUndesired=el('input');introUndesired.readOnly=true;introUndesired.dataset.lc='introUndesired';
  const introState=el('small');introState.className='lc-muted';
  // Takes already made for this character, so Try another changes the camera and the pose.
  let introTakes:{camera:string;pose:string;place:string}[]=[];let introFor='';
  // "Hope Shepard is a 23-year-old…": descriptions from a card start with the name and a verb.
  const loadedName=()=>nameFrom(source.value)||/^([A-Z][\p{L}'’-]+(?:\s[A-Z][\p{L}'’-]+){0,2})\s+(?:is|has|stands|was|wears)\b/u.exec(source.value.trim())?.[1]||'';
  const characterName=()=>studioRef?.name||nameFrom(source.value)||/^([A-Z][\p{L}'’-]+(?:\s[A-Z][\p{L}'’-]+){0,2})\s+(?:is|has|stands|was|wears)\b/u.exec(source.value.trim())?.[1]||'';
  let introSlots:Record<string,string>={};
  const introFeedback=el('textarea');introFeedback.rows=2;introFeedback.maxLength=1000;introFeedback.dataset.lc='introFeedback';introFeedback.placeholder='“love the aquarium, lose the smirk, make it night”';
  const makeIntro=async(revise=false)=> {
    if(revise&&!introFeedback.value.trim())throw new Error('Say what to keep or change first.');
    if(revise&&!Object.keys(introSlots).length)throw new Error('Make an intro card first, then revise it.');
    const who=characterName()||introName.value.trim();
    if(!who)throw new Error('Give the character a name first, so there is something to letter.');
    if(who!==introFor){introTakes=[];introFor=who;}
    const values=Object.fromEntries((Object.keys(sheet) as (keyof typeof sheet)[]).map(k=>[k,sheet[k].box.value]));
    const got=await clocked<IntroCard&{styleFrom:string}>('introCard',{connectionId:connection.value,sheet:values,name:who,description:source.value,anatomy:introAnatomy.checked,lettered:introName.value,earlier:introTakes,...(revise?{feedback:introFeedback.value,current:introSlots}:{})});
    introSlots=got.slots;if(revise)introFeedback.value='';
    introTakes=[...introTakes,{camera:got.camera,pose:got.pose,place:got.place}].slice(-6);
    introPrompt.value=got.prompt;introUndesired.value=got.undesired;another.hidden=false;introRevise.hidden=false;
    introState.textContent=`Take ${introTakes.length} for ${who}: ${got.camera}; ${got.place||'no place given'}.${got.styleFrom?` Style line from the Lumi Studio preset “${got.styleFrom}”.`:''}`;
    notify([`Intro card ready for ${who}, lettered ${got.name}. Copy it into NovelAI.`,...got.notices].join('\n'));
  };
  const introMake=button('Make the intro card',()=>makeIntro(),true);
  const another=button('Try another',()=>makeIntro());another.hidden=true;
  const introRevise=button('Revise',()=>makeIntro(true));introRevise.hidden=true;
  const introCopy=button('Copy prompt',()=>copyText(introPrompt.value,'intro card prompt'));
  const introCopyUndesired=button('Copy',()=>copyText(introUndesired.value,'undesired content'));introCopyUndesired.className='lc-mini';
  introCard.append(el('p','A picture that introduces the character: posed in front of their own name in giant letters, in a place from their story, showing who they are. Each character gets their own pose, place and camera. Made for NovelAI from the character sheet above and the open chat; it changes nothing in the sheet.'),
    field('Name on the card',introName,'Leave empty to use the first name. Four to seven letters spell most reliably.'),introAnatomyLabel,
    row(introMake,another),introState,
    field('Prompt',introPrompt,'Paste into NovelAI. “Text: NAME” has to stay last: NovelAI letters everything after it. Edit anything else.'),row(introCopy),
    field('Add to Undesired Content',introUndesired),row(introCopyUndesired),
    field('What to keep or change',introFeedback,'Say what you liked and what you did not. Revise keeps the rest of this take as it is. For a taste that always applies, add a note that starts with “Intro:” to Your notes.'),row(introRevise));

  // ── 06 Cast picture: up to four of the story's people in one image ──
  const groupCard=remembered(Object.assign(el('details'),{open:true}),'group');groupCard.className='lc-card';groupCard.append(el('summary','Cast picture'));
  const groupList=el('div');groupList.dataset.lc='groupList';
  const groupFormat=el('select');groupFormat.setAttribute('aria-label','Made for');groupFormat.append(option('NovelAI','nai'),option('Plain English (MOSS and similar)','plain'));
  try{groupFormat.value=localStorage.getItem('lumicast.groupFormat')==='plain'?'plain':'nai';}catch{/* not kept */}
  groupFormat.addEventListener('change',()=>{try{localStorage.setItem('lumicast.groupFormat',groupFormat.value);}catch{/* not kept */}});
  const groupTitled=el('input');groupTitled.type='checkbox';const groupTitle=el('input');groupTitle.maxLength=40;groupTitle.autocomplete='off';groupTitle.placeholder='The story’s name';groupTitle.dataset.lc='groupTitle';
  const groupTitledLabel=el('label');groupTitledLabel.className='lc-check';groupTitledLabel.append(groupTitled,document.createTextNode(' Put a title in giant letters behind them'));
  const groupOut=el('div');groupOut.dataset.lc='groupOut';const groupState=el('small');groupState.className='lc-muted';
  const groupFeedback=el('textarea');groupFeedback.rows=2;groupFeedback.maxLength=1000;groupFeedback.dataset.lc='groupFeedback';groupFeedback.placeholder='“move the knight to the left, make it daytime”';
  // Cast members Lumi Studio has, by name, so one can be loaded for Refine without a model call.
  let groupStudio:(StudioCharacter&{member:string})[]=[];
  const groupRefineRow=el('div');groupRefineRow.className='lc-row';groupRefineRow.dataset.lc='groupRefine';
  type Candidate={name:string;description:string;main:boolean;persona:boolean;from:string;box:HTMLInputElement};
  let candidates:Candidate[]=[];let groupTake:unknown=null;let groupEarlier:string[]=[];
  const MAX_CAST=4;
  const findCast=button('Find the cast',async()=> {
    // The card's characters come from Get the characters from this card; it is run here if it has not been.
    if(!listed.length){try{await readCardNow();}catch{/* no card to read: the Cast lorebook and the persona still count */}}
    const roster=await rpc.request<{chat:string;card:string;lore:{name:string;description:string}[];persona:{name:string;description:string}|null}>('castRoster');
    const seen=new Set<string>();const next:Omit<Candidate,'box'>[]=[];
    const add=(name:string,description:string,main:boolean,persona:boolean,from:string)=>{const key=name.toLowerCase();if(!name||seen.has(key))return;seen.add(key);next.push({name,description,main,persona,from});};
    for(const l of listed)add(l.name(),l.description(),l.main,false,l.main?'main character':'from the card');
    for(const l of roster.lore)add(l.name,l.description,false,false,'Cast lorebook');
    if(source.value.trim()&&characterName())add(characterName(),source.value.trim(),false,false,'loaded in LumiCast');
    if(roster.persona)add(roster.persona.name,roster.persona.description,false,true,'my persona');
    groupList.replaceChildren();
    candidates=next.map((c,i)=>{const box=el('input');box.type='checkbox';box.checked=!c.persona&&i<MAX_CAST;const label=el('label');label.className='lc-check';label.append(box,document.createTextNode(` ${c.name} (${c.from})`));groupList.append(label);return {...c,box};});
    if(!groupTitle.value)groupTitle.value=roster.card||roster.chat;
    groupTake=null;groupEarlier=[];
    notify(candidates.length?`${candidates.length} ${candidates.length===1?'person':'people'} found. Tick up to ${MAX_CAST}, then make the picture.`:'Nobody found yet. Open the story’s chat and press Get the characters from this card, then Find the cast again.');
  });
  const makeGroup=async(revise:boolean|'looks'=false)=> {
    const chosen=candidates.filter(c=>c.box.checked);
    if(!chosen.length)throw new Error('Tick at least one person for the cast picture. Press Find the cast first.');
    if(chosen.length>MAX_CAST)throw new Error(`Tick at most ${MAX_CAST} people. More than that and image models mix them up.`);
    if(revise===true&&!groupFeedback.value.trim())throw new Error('Say what to keep or change first.');
    if(revise===true&&!groupTake)throw new Error('Make a cast picture first, then revise it.');
    const rebuild=revise==='looks';
    if(rebuild&&!groupTake)throw new Error('Make a cast picture first.');
    const got=await clocked<GroupPicture&{styleFrom:string;fromStudio:string[];studio:(StudioCharacter&{member:string})[]}>(rebuild?'castRebuild':'castPicture',{connectionId:connection.value,format:groupFormat.value,titled:groupTitled.checked,title:groupTitle.value,
      members:chosen.map(c=>({name:c.name,description:c.description,main:c.main,persona:c.persona})),...(rebuild?{current:groupTake}:revise?{feedback:groupFeedback.value,current:groupTake}:{earlier:groupEarlier})});
    groupTake=got.take;if(!rebuild)groupEarlier=[...groupEarlier,JSON.stringify(got.take).slice(0,600)].slice(-4);if(revise===true)groupFeedback.value='';
    groupStudio=got.studio??[];
    groupRefineRow.replaceChildren();
    if(groupStudio.length){
      groupRefineRow.append(el('small','Fix how someone looks:'));
      for(const entry of groupStudio){const fix=plain(`Refine ${entry.member}`,()=>{if(busy)return;applyStudio(entry);notify(`${entry.member} is loaded in the Character tab. Say what the pictures get wrong in Refine, apply, then press ${sendBack.textContent}. Your cast picture is kept; come back to Pictures and press Use the updated looks.`);});fix.className='lc-mini';groupRefineRow.append(fix);}
    }
    groupLooks.hidden=false;
    groupOut.replaceChildren();
    const pieces=[...got.pieces,...(got.undesired?[{label:'Add to Undesired Content',text:got.undesired}]:[])];
    for(const piece of pieces){
      const area=el('textarea');area.value=piece.text;area.rows=Math.min(10,Math.max(2,piece.text.split('\n').length+1));area.dataset.piece=piece.label;
      const copyPiece=plain('Copy',()=>{void copyText(area.value,piece.label.toLowerCase()).catch(e=>notify(e instanceof Error?e.message:'Nothing to copy.',true));});copyPiece.className='lc-mini';
      groupOut.append(field(piece.label,area),row(copyPiece));
    }
    groupAnother.hidden=false;groupRevise.hidden=false;groupCopyAll.hidden=false;
    groupState.textContent=`${got.summary}.${got.fromStudio.length?` Looks from Lumi Studio: ${got.fromStudio.join(', ')}.`:''}${got.styleFrom?` Style line from the Lumi Studio preset “${got.styleFrom}”.`:''}`;
    notify([rebuild?'Cast picture rebuilt with the looks Lumi Studio has now. Same place, poses and positions; no model call.':`Cast picture ready. ${groupFormat.value==='nai'?'Press Copy all and paste it into NovelAI’s main prompt box.':'Copy the prompt into your image model.'}`,...got.notices].join('\n'));

  };
  // The whole prompt in one copy. NovelAI reads "base | character | character" in its main prompt box, as long as
  // no character box is open there. Edits made in the boxes below are what gets copied.
  const groupCopyAll=plain('Copy all',()=>{
    const areas=Array.from(groupOut.querySelectorAll('textarea')).filter(a=>a.dataset.piece!=='Add to Undesired Content');
    void copyText(areas.map(a=>a.value.trim()).filter(Boolean).join('\n|\n'),'cast picture prompt').catch(e=>notify(e instanceof Error?e.message:'Nothing to copy.',true));
  });groupCopyAll.hidden=true;groupCopyAll.dataset.lc='groupCopyAll';
  const groupMake=button('Make the cast picture',()=>makeGroup(),true);
  const groupAnother=button('Try another',()=>makeGroup());groupAnother.hidden=true;
  const groupRevise=button('Revise',()=>makeGroup(true));groupRevise.hidden=true;
  const groupLooks=button('Use the updated looks',()=>makeGroup('looks'));groupLooks.hidden=true;
  groupCard.append(el('p',`One picture of the story’s people together, in a place from the card, each doing something of their own. Up to ${MAX_CAST} people; more than that and image models mix them up. It changes nothing in any character.`),
    row(findCast),groupList,field('Made for',groupFormat,'NovelAI gets tags, with each person in their own block. Plain English is one prompt, and stays safe for work.'),
    groupTitledLabel,field('Title',groupTitle,'Only used when the box above is ticked. Short titles spell most reliably.'),
    row(groupMake,groupAnother,groupLooks,groupCopyAll),groupState,groupRefineRow,el('small','Your cast and this staging are kept while you fix a character in the Character tab. Use the updated looks then puts the new tags into the same staging, with no model call.'),el('small','Copy all is the way to go: it puts the base prompt and everyone, left to right, in one text split by “|”. Paste it into NovelAI’s main prompt box with no character boxes open. The separate boxes below are for editing, or for NovelAI’s own character boxes if you prefer them.'),groupOut,
    field('What to keep or change',groupFeedback,'Revise keeps the rest of this staging as it is.'),row(groupRevise));

  const searchCard=el('details');searchCard.className='lc-card';searchCard.append(el('summary','Find a real tag'));
  const query=el('input');query.maxLength=100;const found=el('div');
  const search=button('Search Danbooru',async()=> {
    const matches=await rpc.request<VerifiedTag[]>('search',{query:query.value});found.replaceChildren();
    if(!matches.length)found.append(el('p','No matching general tags found. Try another spelling.'));
    for(const match of matches){const p=el('p');const link=el('a',match.name);link.href=match.url;link.target='_blank';link.rel='noopener noreferrer';p.append(link,document.createTextNode(` · ${match.count.toLocaleString()} posts`));found.append(p);}
    notify('Search complete. Popularity is not an Anima quality score.');
  });
  searchCard.append(field('Tag name or the start of one',query,'Lists Danbooru tags that begin with what you type, most used first, so you can check a tag exists before adding it to a field. No images are fetched.'),search,found);

  // Four tabs, left to right in the order a character is made: bring one in, get the look right, make pictures.
  // The sections stay where they are in the page; a tab only decides which are shown and in what order.
  const working=el('p');working.className='lc-working';working.dataset.lc='working';
  const tabBar=el('div');tabBar.className='lc-tabs';tabBar.setAttribute('role','tablist');
  const leads:HTMLElement[]=[];let slot=10;
  const panel=(id:string,label:string,about:string,...children:HTMLElement[])=>{
    const tab=el('button',label);tab.type='button';tab.className='lc-tab';tab.setAttribute('role','tab');tab.dataset.tab=id;tab.addEventListener('click',()=>showTab(id));
    const lead=el('p',about);lead.className='lc-lead';
    for(const node of [lead,...children]){node.dataset.tab=id;node.style.order=String(slot++);}
    tabBar.append(tab);tabs.push({id,tab});leads.push(lead);
  };
  panel('start','1 · Get a character','Start here. Pull characters out of the story you are playing, or paste a description of your own. Either way you end up with one character loaded in the next tab.',castCard,input);
  panel('character','2 · Character','The character you are working on. The sheet is what Lumi Studio draws from. If pictures come out wrong, say how in Refine, then send the sheet to Lumi Studio.',studioNews,gapsCard,sheetCard,refine);
  panel('pictures','3 · Pictures','Prompts for pictures: an intro card for the loaded character, a cast picture of several people from the story, or the loaded character copied for another app. None of them changes a character.',introCard,groupCard,output);
  panel('setup','Setup','Set once: which model LumiCast uses and your tag services. The last one is an extra most people will not need.',settings,searchCard);
  intro.style.order='1';tabBar.style.order='2';working.style.order='3';status.style.order='4';
  const footer=el('p','LumiCast 0.25.3 · Draft stays in this tab until reload.');footer.style.order='99';
  app.append(intro,settings,status,studioNews,castCard,input,gapsCard,output,refine,sheetCard,introCard,groupCard,searchCard,tabBar,working,...leads,footer);
  try{showTab(localStorage.getItem('lumicast.tab')||'start',false);}catch{showTab('start',false);}
  const controls=[readOoc,readCard,saveLoaded,introMake,another,introRevise,findCast,groupMake,groupAnother,groupRevise,groupLooks,introCopy,introCopyUndesired,translate,studio,sendBack,writeMoss,again,save,refreshButton,testGel,saveNotes,saveQuality,startOver,verify,rebuild,copy,copyTags,copyProse,suggest,apply,search,...Object.values(sheet).map(f=>f.copyField)];

  storyPick.addEventListener('change',()=>share());rolePick.addEventListener('change',()=>share());
  void loadStories(false);
  // Every change to the sheet is offered to Lumi Studio, a moment after typing stops.
  let shareTimer:ReturnType<typeof setTimeout>|undefined;
  function share(){
    clearTimeout(shareTimer);
    shareTimer=setTimeout(()=> {
      const values=Object.fromEntries((Object.keys(sheet) as (keyof typeof sheet)[]).map(k=>[k,sheet[k].box.value]));
      if(!Object.values(values).some(v=>v.trim()))return;
      void rpc.request('publish',{sheet:values,description:source.value,story:storyOf()})
        .then(()=>{if(!closed)shareState.textContent='Ready for Fill from LumiCast in Lumi Studio.';})
        .catch(e=>{if(!closed)shareState.textContent=`Not shared with Lumi Studio: ${e instanceof Error?e.message:'unknown error'} Copy the fields by hand.`;});
    },400);
  }
  function showSheet(){
    if(!result)return;
    for(const key of Object.keys(sheet) as (keyof typeof sheet)[])sheet[key].box.value=result.sheet[key]??'';
    gapsBox.replaceChildren();gapsCard.hidden=!result.gaps.length;
    if(result.gaps.length) {
      gapsBox.append(el('strong','Worth pinning down'));
      const list=el('ul');result.gaps.forEach(g=>list.append(el('li',`${g.kind==='missing'?'Not stated':'Vague'}: ${g.what}. ${g.note}`)));
      statedAgain.value=stated.value;
      gapsBox.append(list,el('small','LumiCast does not fill these in. Add what you know here and translate again.'),row(statedAgain,again));
    }
    // The sheet holds the character and the outfit, so that is what the sources list covers.
    const view=result.views.outfit;
    provenance.replaceChildren();
    view.tags.forEach(t=> {
      const item=el('div');item.className='lc-provenance';const link=el('a',`${t.name} · ${t.source==='Notes'?'from your notes':t.source}${t.aliasFrom ? ` · alias: ${t.aliasFrom}` : ''}`);link.href=t.url;link.target='_blank';link.rel='noopener noreferrer';
      item.append(link,el('blockquote',t.evidence));provenance.append(item);
    });
    issues.replaceChildren();result.issues.forEach(i=>issues.append(el('p',`${i.kind}: ${i.message}`),el('blockquote',i.evidence.join(' / '))));
    sourceQuotes.replaceChildren(el('p','Passages the result was built from:'));
    view.evidence.forEach(t=>sourceQuotes.append(el('blockquote',t.evidence)));
    pending=[];proposed.replaceChildren();reply.textContent='';
    share();
  }
  // Every scope comes back from one translation, so changing Include only re-renders this part.
  /** The Anima prompt as shown: quality tags, booru tags, then the caption unless it is turned off. */
  function built(list:(string|import('./contracts').Weighted)[],caption:string){
    const text=withQuality(assemble(list,captionMode.value==='none'?'':caption),quality.value,list.length>0);
    return weightsFor.value==='nai'?text.replace(/\(([^():\n]+):\s*([\d.]+)\)/g,(_m,tag:string,weight:string)=>`${weight}::${tag.trim()} ::`):text;
  }
  function showStandalone(){
    if(!result)return;
    const view=result.views[scope.value as Scope];
    // Without a pose the figure has nothing to stand on and gets cropped; one plain pose fixes that. The sheet never gets it.
    const list=view.tags.map(t=>({name:t.name,weight:t.weight}));
    const posed=scope.value!=='scene'&&list.length>0&&!list.some(t=>POSE.test(t.name));
    if(posed)list.push({name:'standing',weight:undefined});
    tags.value=list.map(t=>formatWeighted(t)).join(', ');prose.value=view.prose;prompt.value=built(list,view.prose);verified=true;edited=false;
    const mine=view.tags.filter(t=>t.source==='Notes').length;
    tagState.textContent=view.tags.length ? `${view.tags.length} tags: ${mine?`${mine} from your notes as you wrote them, the rest`:'each'} a live booru tag.${posed?' “standing” is added so the figure has a pose; change it freely.':''} ${result.model}.` : `No verified tags to show here. ${result.model}.`;
    update();
  }
  function showTab(id:string,keep=true){
    const known=tabs.some(t=>t.id===id)?id:'start';
    app.dataset.show=known;
    for(const t of tabs){t.tab.setAttribute('aria-selected',String(t.id===known));t.tab.classList.toggle('lc-tab-on',t.id===known);}
    if(keep)try{localStorage.setItem('lumicast.tab',known);}catch{/* not kept */}
  }
  function update(){
    try{const who=studioRef?.name||loadedName();working.textContent=who?`Working on: ${who}${studioRef?' (from Lumi Studio)':''}`:'No character loaded yet. Start in “1 · Get a character”.';}catch{/* still setting up */}
    for(const c of [...controls,...castButtons])c.disabled=busy;
    rebuild.disabled=busy||(!verified&&!!tags.value.trim());apply.disabled=busy||!pending.length;copy.disabled=busy||!prompt.value.trim();cancel.hidden=!busy;
    for(const node of [refineMode,connection,castConnection,thinking,gelUser,gelKey,clearKey])node.disabled=busy;
    for(const node of [source,stated,statedAgain,feedback,notes,quality,tags,prose,prompt,...Object.values(sheet).map(f=>f.box)])node.readOnly=busy;
  }
  // A long request shows its current step and a running clock, so a slow model never looks frozen.
  async function clocked<T>(action:string,input:unknown):Promise<T>{
    const started=Date.now();let stage='Starting…';
    const tick=()=>notify(`${stage} ${Math.round((Date.now()-started)/1000)} s`);
    tick();const clock=setInterval(tick,1000);
    try{return await rpc.request<T>(action,input,next=>{stage=next;tick();});}finally{clearInterval(clock);}
  }
  function notify(message:string,error=false){if(closed)return;status.textContent=message;status.dataset.error=String(error);}
  function row(...children:HTMLElement[]){const n=el('div');n.className='lc-row';n.append(...children);return n;}
  function card(title:string){const n=el('section');n.className='lc-card';n.append(el('h2',title));return n;}
  function button(label:string,action:()=>void|Promise<void>,primary=false){const b=el('button',label);b.type='button';if(primary)b.className='lc-primary';b.addEventListener('click',()=>{if(busy||closed)return;busy=true;update();notify('Working…');void Promise.resolve().then(action).catch(e=>notify(e instanceof Error?e.message:'The operation failed.',true)).finally(()=>{busy=false;if(!closed)update();});});return b;}
  async function refresh(){
    const snapshot=await rpc.request<Snapshot>('snapshot');if(closed)return;
    const selected=connection.value||snapshot.settings.connectionId;connection.replaceChildren();connection.append(option('Select a generative connection',''));
    for(const c of snapshot.connections){const o=option(`${c.name} · ${c.provider} / ${c.model}${c.supported?'':' (not generative)'}`,c.id);o.disabled=!c.supported;connection.append(o);}
    const castSelected=castConnection.options.length?castConnection.value:snapshot.settings.castConnectionId;castConnection.replaceChildren(option('Same as the connection above',''));
    for(const c of snapshot.connections){const o=option(`${c.name} · ${c.provider} / ${c.model}`,c.id);o.disabled=!c.supported;castConnection.append(o);}
    castConnection.value=castSelected;
    connection.value=selected;gelUser.value=snapshot.settings.gelUser;notes.value=snapshot.settings.notes;thinking.value=snapshot.settings.thinking||'light';quality.value=snapshot.settings.quality;
    credentialNotice.textContent=snapshot.settings.hasGelKey?'Gelbooru key saved.':'Danbooru works without credentials. Gelbooru requires its account API key.';
    if(!connection.value)settings.open=true;
  }
  source.addEventListener('input',()=>{revision++;if(result)notify('Description changed. Translate again to refresh the result.');});
  const factsChanged=(from:HTMLInputElement,to:HTMLInputElement)=>from.addEventListener('input',()=>{to.value=from.value;revision++;if(result)notify('Known facts changed. Translate again to refresh the result.');});
  factsChanged(stated,statedAgain);factsChanged(statedAgain,stated);
  captionMode.addEventListener('change',()=>{try{localStorage.setItem('lumicast.caption',captionMode.value);}catch{/* not kept */}if(result&&(verified||!tags.value.trim()))prompt.value=built(splitTags(tags.value),prose.value);notify(captionMode.value==='none'?'Caption turned off. The prompt is tags only.':'Caption turned back on.');});
  weightsFor.addEventListener('change',()=>{try{localStorage.setItem('lumicast.target',weightsFor.value);}catch{/* not kept */}if(result&&(verified||!tags.value.trim()))prompt.value=built(splitTags(tags.value),prose.value);notify(weightsFor.value==='nai'?'Weights are now written the NovelAI way.':'Weights are now written the Anima way.');});
  scope.addEventListener('change',()=>{if(busy||!result)return;const replaced=edited;showStandalone();if(replaced)notify('Standalone fields reset from the translation; your manual edits there were replaced.');});
  tags.addEventListener('input',()=>{verified=false;edited=true;tagState.textContent='Tags edited — verify existence before rebuilding. Clear all tags to use the caption only.';update();});
  prose.addEventListener('input',()=>{edited=true;notify('Caption changed. Rebuild to apply it to the prompt.');});
  prompt.addEventListener('input',()=>{edited=true;update();});
  busy=true;update();void refresh().then(()=>notify('Paste an appearance and choose Translate.')).catch(e=>notify(e.message,true)).finally(()=>{busy=false;if(!closed){update();void checkStudio();}});
  // A cheap in-memory read, only while the panel is showing.
  const studioTimer=setInterval(()=>void checkStudio(),options.studioPollMs??3000);
  const lookNow=()=>void checkStudio();
  document.addEventListener('visibilitychange',lookNow);
  const target=globalThis as {addEventListener?:(t:string,f:()=>void)=>void;removeEventListener?:(t:string,f:()=>void)=>void};
  target.addEventListener?.('focus',lookNow);
  return () => {closed=true;clearInterval(studioTimer);document.removeEventListener('visibilitychange',lookNow);target.removeEventListener?.('focus',lookNow);ctx.sendToBackend({type:'lumicast:request',id:uuid(),action:'cancel'});offOoc();rpc.destroy();removeStyle();tab.destroy();};
}
