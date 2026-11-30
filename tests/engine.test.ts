import { test, expect } from 'bun:test';
import { Translator, parseExtraction, removeConflicts, leanBody, cleanAdded, cleanAttitude } from '../src/engine';
import { assemble, cupSize, editList, heightCm, nameFrom, withQuality, formatWeighted, inScope, isGenerative, parseWeighted, type TagDictionary, type TagRow, type TranslateOptions } from '../src/contracts';
import { cases, narratedFiller } from './fixtures';
const dictionary:TagDictionary={resolve:async name=>({name,source:'Danbooru',count:10,wiki:`Definition of ${name}`,url:'https://danbooru.donmai.us/wiki_pages/'+name}),search:async()=>[]};
const signal=()=>new AbortController().signal;
/** Engine fed fixed responses for the extraction call and then the review call. */
function run(source:string,extraction:unknown,review:unknown,options?:TranslateOptions,dict=dictionary) {
  let calls=0;const inputs:string[]=[];
  const engine=new Translator(async(_system,input)=>{inputs.push(input);const value=++calls===1?extraction:review;return typeof value==='string'?value:JSON.stringify(value);},dict);
  return engine.translate(source,signal(),'model',options).then(result=>({result,inputs,calls}));
}
const hair={traits:[{id:'1',group:'hair',evidence:'red hair',tags:['red_hair'],detail:'Red hair'}]};

for(const fixture of cases)test(fixture.name,async()=> {
  const {result,calls}=await run(fixture.source,{traits:fixture.traits},{drop:fixture.drop??[],captions:{character:fixture.caption??''},issues:fixture.issues??[]},{scope:fixture.scope});
  expect(calls).toBe(2);expect(result.tags.map(t=>t.name)).toEqual(fixture.tags);
  if(fixture.prose)expect(result.prose).toBe(fixture.prose);
  if(fixture.absent)expect(result.prompt).not.toMatch(fixture.absent);
  for(const trait of result.evidence)expect(fixture.source).toContain(trait.evidence);
  expect(result.issues.length).toBe(fixture.issues?.length??0);
  expect(result.prompt).not.toMatch(/masterpiece|best quality|score_7|looking at viewer|beautiful/);
});
test('one run yields every scope; character is the default and says what it hides',async()=> {
  const fixture=cases.find(c=>c.name.includes('character only'))!;
  const {result,calls}=await run(fixture.source,{traits:fixture.traits},{drop:[],captions:{character:fixture.caption,outfit:'She wears an oversized hoodie and thin leggings.',scene:'She looks bored, chin in her palm.'},issues:[]});
  expect(calls).toBe(2);expect(result.prompt).toBe(result.views.character.prompt);
  expect(result.evidence.every(t=>inScope(t.group,'character'))).toBe(true);
  expect(result.notices.join(' ')).toContain('6 clothing, pose or scene details are hidden');
  expect(result.prompt).not.toMatch(narratedFiller);expect(result.prompt).not.toMatch(/hoodie|leggings|bored|solo/);
  for(const scope of ['outfit','scene'] as const)expect(result.views[scope].tags.map(t=>t.name)).toEqual(cases.find(c=>c.scope===scope&&c.name.startsWith('narrated'))!.tags);
  expect(result.views.outfit.prose).toBe(`${fixture.caption} She wears an oversized hoodie and thin leggings.`);
  expect(result.views.scene.prose).toBe(`${fixture.caption} She wears an oversized hoodie and thin leggings. She looks bored, chin in her palm.`);
  expect(result.views.outfit.notices.join(' ')).toContain('4 pose or scene details are hidden');expect(result.views.scene.notices.join(' ')).not.toContain('hidden');
  // Shared tags are identical across views: the scopes cannot disagree with each other.
  expect(result.views.scene.tags.filter(t=>t.name!=='solo').slice(0,result.tags.length)).toEqual(result.tags);
});
test('a scope with nothing in it is an empty view with a notice, not a failed run',async()=> {
  const {result}=await run('A red scarf.',{traits:[{id:'1',group:'outfit',evidence:'A red scarf.',tags:['red_scarf'],detail:'A red scarf'}]},{});
  expect(result.prompt).toBe('');expect(result.notices.join(' ')).toContain('Nothing in this description is about the character');
  expect(result.views.outfit.prompt).toBe('red scarf\n\nA red scarf.');
});
test('a caption segment missing or unusable falls back for that segment only',async()=> {
  const traits=[{id:'1',group:'hair',evidence:'red hair',tags:[],detail:'Red hair'},{id:'2',group:'outfit',evidence:'a coat',tags:[],detail:'A long coat'}];
  const {result}=await run('red hair and a coat',{traits},{captions:{character:'Vivid red hair.',outfit:7,scene:'She waves.'}});
  expect(result.views.scene.prose).toBe('Vivid red hair. A long coat.');expect(result.views.scene.notices.join(' ')).toContain('no usable caption for part');expect(result.prose).toBe('Vivid red hair.');
});
test('stated character type is quotable evidence, reaches the model, and is absent by default',async()=> {
  const traits=[{id:'1',group:'subject',evidence:'femboy',tags:['trap'],detail:'A feminine-presenting young man'},{id:'2',group:'hair',evidence:'silver hair',tags:['silver_hair'],detail:'Silver hair'}];
  const without=await run('He has silver hair.',{traits},{});
  expect(without.result.tags.map(t=>t.name)).toEqual(['silver_hair']);expect(JSON.parse(without.inputs[0])).toEqual({description:'He has silver hair.'});
  const withType=await run('He has silver hair.',{traits},{captions:{character:'A feminine-presenting young man with silver hair.'}},{stated:' femboy, android '});
  expect(withType.result.prompt).toBe('trap, silver hair\n\nA feminine-presenting young man with silver hair.');
  expect(JSON.parse(withType.inputs[0]).stated).toBe('femboy, android');expect(withType.result.notices.join(' ')).not.toContain('left out');
  await expect(run('x',{traits},{},{stated:'y'.repeat(301)})).rejects.toThrow('Invalid known facts');
  expect((await run('Silver hair.',{traits:[traits[1]]},{},{stated:'she is a D cup'})).result.tags.map(t=>[t.name,t.weight])).toEqual([['silver_hair',undefined],['medium_breasts',1.3]]);
});
test('tags follow identity order however the model ordered its traits',async()=> {
  const traits=[{id:'a',group:'outfit',evidence:'a coat',tags:['coat']},{id:'b',group:'hair',evidence:'red hair',tags:['red_hair']},{id:'c',group:'subject',evidence:'She',tags:['1girl']}];
  expect((await run('She has red hair and a coat',{traits},{},{scope:'scene'})).result.tags.map(t=>t.name)).toEqual(['1girl','red_hair','coat']);
});
test('one ungrounded trait is skipped with a notice; wholly ungrounded output is rejected',async()=> {
  const mixed={traits:[...hair.traits,{id:'2',group:'face',evidence:'blue eyes',tags:['blue_eyes'],detail:'Blue eyes'}]};
  const {result}=await run('red hair',mixed,{});
  expect(result.tags.map(t=>t.name)).toEqual(['red_hair']);expect(result.prompt).not.toContain('blue');expect(result.notices.join(' ')).toContain('1 extracted detail was left out');
  expect(()=>parseExtraction(JSON.stringify({traits:[{id:'t1',evidence:'blue eyes',tags:['blue_eyes']}]}),'red hair')).toThrow('did not quote');
});
test('retyped quotes and dashes still ground; duplicate ids, bad tags and legacy single tags are repaired',()=> {
  const source='Dark—near-black—hair.  She’s “tiny”.';
  const parsed=parseExtraction(JSON.stringify({traits:[{id:'x',group:'hair',evidence:'Dark - near-black - hair',tag:'black_hair',detail:'Near-black hair'},{id:'x',group:'nonsense',evidence:'She\'s "tiny"',tags:['petite','{bad:1.2}',7,'petite']}]}),source);
  expect(parsed.skipped).toBe(0);expect(parsed.traits.map(t=>t.id)).toEqual(['x','trait-2']);
  expect(parsed.traits[0].tags).toEqual(['black_hair']);expect(parsed.traits[1].tags).toEqual(['petite']);
  expect(parsed.traits[1].group).toBe('body');expect(parsed.traits[1].detail).toBe('She\'s "tiny"');
});
test('review can only drop: unknown names and attempts to add tags are ignored',async()=> {
  const {result}=await run('red hair',hair,{drop:['blue_eyes',null],keep:['blue_eyes'],tags:['blue_eyes'],captions:{character:'Red hair.'}});
  expect(result.tags.map(t=>t.name)).toEqual(['red_hair']);expect(result.prompt).toBe('red hair\n\nRed hair.');
});
test('unusable review output keeps verified tags and first-pass wording instead of failing',async()=> {
  for(const review of ['Sure! Here is the prompt','[]']) {
    const {result}=await run('red hair',hair,review);
    expect(result.prompt).toBe('red hair\n\nRed hair.');
  }
  expect((await run('red hair',hair,'not json')).result.notices.join(' ')).toContain('review step returned unusable text');
});
test('caption citing a number the description never gave falls back to first-pass wording',async()=> {
  const {result}=await run('red hair',hair,{drop:[],captions:{character:'A 19-year-old with red_hair.'}});
  expect(result.prose).toBe('Red hair.');expect(result.notices.join(' ')).toContain('no usable caption for part');
  expect((await run('red hair',hair,{captions:{character:'Vivid red_hair worn loose.'}})).result.prose).toBe('Vivid red hair worn loose.');
});
test('extraction failure, cancellation and oversized input fail clearly',async()=> {
  await expect(run('red hair','not json',{})).rejects.toThrow('valid translator JSON');
  await expect(run('a'.repeat(12_001),hair,{})).rejects.toThrow('Invalid description');
  await expect(run('red hair',{traits:[]},{})).rejects.toThrow('No explicit visual traits');
  const c=new AbortController();c.abort();
  await expect(new Translator(async()=>{throw new Error('must not call');},dictionary).translate('red hair',c.signal,'model')).rejects.toThrow();
});
test('provider failure during review is not swallowed as bad output',async()=> {
  let n=0;const engine=new Translator(async()=>{if(++n===2)throw new Error('provider down');return JSON.stringify(hair);},dictionary);
  await expect(engine.translate('red hair',signal(),'model')).rejects.toThrow('provider down');
});
test('stated cup size becomes one fixed breast-size tag that the model cannot override or drop',async()=> {
  for(const guess of ['b_cup','medium_breasts','large_breasts']) {
    const lookedUp:string[]=[];
    const {result,inputs}=await run('B cup, slim waist.',{traits:[{id:'c',group:'body',evidence:'B cup, slim waist.',tags:[guess,'narrow_waist'],detail:'A slim waist'}]},{drop:['small_breasts'],captions:{character:'A slim waist.'}},undefined,{...dictionary,resolve:async name=>{lookedUp.push(name);return dictionary.resolve(name,signal());}});
    expect(lookedUp.sort()).toEqual(['narrow_waist','small_breasts']);expect(result.prompt).toBe('small breasts, narrow waist\n\nA slim waist.');
    expect(result.notices).toContain('B cup was converted to small_breasts.');expect(JSON.parse(inputs[1]).candidates.map((c:{name:string})=>c.name)).toEqual(['narrow_waist']);
  }
  const mixed=await run('Mara is a B cup; Sol is a D cup.',{traits:[{id:'c',group:'body',evidence:'Mara is a B cup',tags:['small_breasts'],detail:'Mara has a small bust'}]},{});
  expect(mixed.result.tags).toEqual([]);expect(mixed.result.notices.join(' ')).toContain('Several cup sizes');
});
test('cup labels are read as measurements, not crockery or verbs',()=> {
  expect(cupSize('Figure: B cup, 24-33 measurements.')).toEqual({label:'B cup',tag:'small_breasts'});
  expect(cupSize('she is an A cup')).toEqual({label:'A cup',tag:'small_breasts'});
  expect(cupSize('a generous d-cup')).toEqual({label:'d-cup',tag:'large_breasts'});
  expect(cupSize('wears a 32C')).toEqual({label:'32C',tag:'medium_breasts'});
  expect(cupSize('DD cups')).toEqual({label:'DD cups',tag:'large_breasts'});
  for(const text of ['A cup of coffee in hand.','A cup sits on the desk.','I cup her face.','holding a b cup','no chest described'])expect(cupSize(text)).toBeNull();
  expect(cupSize('B cup at 20, C cup now')).toBe('mixed');
});
test('without a cup label a described size passes through review like any tag',async()=> {
  const traits=[{id:'1',group:'body',evidence:'a small chest',tags:['small_breasts'],detail:'A small chest'}];
  expect((await run('a small chest',{traits},{})).result.tags.map(t=>t.name)).toEqual(['small_breasts']);
  expect((await run('a small chest',{traits},{drop:['small_breasts']})).result.tags).toEqual([]);
});
test('dictionary outage leaves the caption and no unverified tags',async()=> {
  const {result}=await run('red hair',hair,{captions:{character:'Red hair.'}},undefined,{...dictionary,resolve:async()=>{throw new Error('offline');}});
  expect(result.prompt).toBe('Red hair.');expect(result.notices.join(' ')).toContain('tag service was unavailable');
});
test('nonexistent tags are named in a notice; aliases collapse to one canonical tag',async()=> {
  const dict={...dictionary,resolve:async(name:string)=>name==='made_up_tag'?null:dictionary.resolve(name==='gray_hair'?'grey_hair':name,signal())};
  const {result}=await run('grey hair',{traits:[{id:'1',group:'hair',evidence:'grey hair',tags:['gray_hair','grey_hair','made_up_tag'],detail:'Grey hair'}]},{},undefined,dict);
  expect(result.tags.map(t=>t.name)).toEqual(['grey_hair']);expect(result.notices.join(' ')).toContain('“made_up_tag” is not a live booru tag');
});
test('candidate tags are capped and wiki text is trimmed before review',async()=> {
  const words=Array.from({length:12},(_,i)=>`w${i}`);const source=words.join(' ');
  const traits=words.map((w,i)=>({id:w,group:'body',evidence:w,tags:[0,1,2,3].map(n=>`tag_${i}_${n}`),detail:w}));
  const {result,inputs}=await run(source,{traits},{},undefined,{...dictionary,resolve:async name=>({name,source:'Danbooru',count:1,wiki:'x'.repeat(4000),url:''})});
  expect(result.tags.length).toBe(40);expect(JSON.parse(inputs[1]).candidates.every((c:{definition:string})=>c.definition.length===300)).toBe(true);
});
test('conflicting global tags drop together',async()=> {
  const row=(name:string):TagRow=>({name,source:'Danbooru',count:1,wiki:'',url:'',traitId:'1',evidence:'x'});
  expect(removeConflicts(['blue_eyes','brown_eyes','black_hair','white_hair','small_breasts','flat_chest','smile'].map(row)).map(r=>r.name)).toEqual(['smile']);
  expect(assemble(['blue_eyes','blue eyes'],'A narrow face.')).toBe('blue eyes\n\nA narrow face.');
  const {result}=await run('Black hair. White hair.',{traits:[{id:'1',group:'hair',evidence:'Black hair.',tags:['black_hair'],detail:'Black hair'},{id:'2',group:'hair',evidence:'White hair.',tags:['white_hair'],detail:'White hair'}]},{});
  expect(result.tags).toEqual([]);expect(result.prose).toBe('Black hair. White hair.');expect(result.notices.join(' ')).toContain('Conflicting tags');
});
test('genuine uncertainty withholds only the affected trait\'s tags',async()=> {
  const traits=[{id:'eyes',group:'face',evidence:'Blue or grey eyes.',tags:['blue_eyes'],detail:'Blue or grey eyes'},{id:'hair',group:'hair',evidence:'Red hair.',tags:['red_hair'],detail:'Red hair'}];
  for(const anchor of [{traitIds:['eyes']},{evidence:'Blue or grey eyes.'}]) {
    const {result}=await run('Blue or grey eyes. Red hair.',{traits},{drop:[],captions:{character:'Red hair. Blue or grey eyes.'},issues:[{kind:'ambiguity',...anchor,message:'The source gives two eye-color alternatives.'}]});
    expect(result.tags.map(t=>t.name)).toEqual(['red_hair']);expect(result.prose).toContain('Blue or grey eyes');expect(result.issues[0].evidence).toEqual(['Blue or grey eyes.']);
  }
});
test('a malformed or invented uncertainty note no longer costs the whole result',async()=> {
  const traits=[{id:'hair',group:'hair',evidence:'Red hair.',tags:['red_hair'],detail:'Red hair'},{id:'face',group:'face',evidence:'A narrow face.',tags:['narrow_face'],detail:'A narrow face'}];
  const source='Red hair. A narrow face.';
  const located=await run(source,{traits},{captions:{character:source},issues:[{kind:'warning',evidence:['Red hair.'],message:'Review this interpretation.'}]});
  expect(located.result.tags.map(t=>t.name)).toEqual(['narrow_face']);expect(located.result.issues).toEqual([]);expect(located.result.notices.join(' ')).toContain('malformed uncertainty note');
  for(const issue of [{kind:'ambiguity or contradiction',evidence:[],message:'A possible conflict.'},{kind:'contradiction',evidence:['blue eyes'],message:'Two colors.'},{kind:'ambiguity',evidence:['Red hair.'],message:'Age not specified.'}]) {
    const {result}=await run(source,{traits},{captions:{character:source},issues:[issue]});
    expect(result.tags.map(t=>t.name)).toEqual(['red_hair','narrow_face']);expect(result.issues).toEqual([]);expect(result.notices.length).toBeGreaterThan(0);
  }
});
test('non-generative models blocked without guessed model IDs',()=> {
  expect(isGenerative('typesafe/jev-1.13')).toBe(false);expect(isGenerative('openai/luna-decisions')).toBe(false);expect(isGenerative('text-embedding')).toBe(false);expect(isGenerative('provider/generative-text')).toBe(true);
});
test('weights parse, survive assembly, and reject nonsense',()=> {
  expect(parseWeighted('(trap:1.4)')).toEqual({name:'trap',weight:1.4});expect(parseWeighted('( Red Hair : 2 )')).toEqual({name:'red_hair',weight:2});
  expect(parseWeighted('(trap:1)')).toEqual({name:'trap'});expect(parseWeighted('trap_(object)')).toEqual({name:'trap_(object)'});
  expect(()=>parseWeighted('(trap:9)')).toThrow('between 0.1 and 3');expect(()=>parseWeighted('(trap:0)')).toThrow();
  expect(formatWeighted({name:'red_hair',weight:1.4})).toBe('(red_hair:1.4)');
  expect(assemble(['(red_hair:1.4)','red hair','score_7',{name:'blue_eyes',weight:2}],'A face.')).toBe('(red hair:1.4), score_7, (blue eyes:2)\n\nA face.');
});
test('a weight reaches the prompt only when the user\'s notes give that number',async()=> {
  const extraction={traits:[{id:'1',group:'hair',evidence:'red hair',tags:['(red_hair:1.4)','(short_hair:2)'],detail:'Red hair'}]};
  expect((await run('red hair',extraction,{})).result.prompt).toBe('red hair, short hair\n\nRed hair.');
  const noted=await run('red hair',extraction,{},{notes:'Weight red_hair at 1.4 for redheads.'});
  expect(noted.result.prompt).toBe('(red hair:1.4), short hair\n\nRed hair.');expect(noted.result.tags[0].weight).toBe(1.4);
  expect(JSON.parse(noted.inputs[0])).toEqual({notes:'Weight red_hair at 1.4 for redheads.',description:'red hair'});
  // A note is quotable evidence, so a tag the note asks for is grounded.
  const fromNote=await run('An android.',{traits:[{id:'1',group:'body',evidence:'add panel seams',tags:['panel_lines'],detail:'Visible panel seams'}]},{},{notes:'Androids: add panel seams.'});
  expect(fromNote.result.tags.map(t=>t.name)).toEqual(['panel_lines']);
});
const refineWith=(response:unknown,input:Partial<Parameters<Translator['refine']>[0]>={},dict=dictionary)=> {
  const inputs:string[]=[];
  return new Translator(async(_s,i)=>{inputs.push(i);return typeof response==='string'?response:JSON.stringify(response);},dict)
    .refine({tags:['1boy','(trap:1.4)','blue_eyes'],caption:'A slender young man.',feedback:'Reads too masculine and the eyes should be purple.',...input},signal(),'model').then(result=>({result,inputs}));
};
test('refine proposes only grounded changes: known tags to remove or weight, verified tags to add',async()=> {
  const dict={...dictionary,resolve:async(name:string)=>name==='very_feminine_boy'?null:{...(await dictionary.resolve(name==='violet_eyes'?'purple_eyes':name,signal()))!,wiki:'Eyes that are   coloured purple.'}};
  const {result,inputs}=await refineWith({reply:'The type tag is being outweighed.',
    remove:[{tag:'blue_eyes',why:'pulls the wrong colour'},{tag:'green_eyes',why:'not in the prompt'}],
    weight:[{tag:'trap',weight:1.8,why:'still ignored'},{tag:'1boy',weight:44,why:'bad number'},{tag:'not_here',weight:1.5}],
    add:[{tag:'violet_eyes',weight:1.3,why:'asked colour'},{tag:'purple_eyes',why:'duplicate after alias'},{tag:'very_feminine_boy',why:'guess'},{tag:'1boy',why:'already there'},{tag:'androgynous',weight:null,why:'softens the read'}],
    phrases:[{phrase:'Soft_Feminine (face).',why:'no tag says it'},{phrase:'x',why:'too short'}],caption:'ignored now'},{description:'desc',stated:'femboy',notes:'my notes'},dict);
  // The caption is no longer sent or suggested: it only ever fed LumiCast's own prompt.
  expect(JSON.parse(inputs[0])).toEqual({tags:['1boy','(trap:1.4)','blue_eyes'],feedback:'Reads too masculine and the eyes should be purple.',description:'desc',stated:'femboy',notes:'my notes'});
  expect(result.reply).toBe('The type tag is being outweighed.');
  expect(result.proposals.map(p=>[p.kind,p.tag,p.weight])).toEqual([['remove','blue_eyes',undefined],['weight','trap',1.8],['add','purple_eyes',1.3],['add','androgynous',undefined],['phrase',undefined,undefined]]);
  expect(result.proposals[2].definition).toBe('Eyes that are coloured purple.');expect(result.proposals[4].text).toBe('soft feminine face');
  expect(result.notices.join(' ')).toContain('“very_feminine_boy” is not a live booru tag');
});
test('refine handles vague feedback, empty input and bad output without inventing changes',async()=> {
  const vague=await refineWith({reply:'Which part looked wrong: the face, the body or the clothing?',remove:[],add:[],weight:[],caption:null});
  expect(vague.result.proposals).toEqual([]);expect(vague.result.reply).toContain('Which part');
  expect((await refineWith({})).result.reply).toContain('no changes');
  expect((await refineWith({caption:'A slender young man.'})).result.proposals).toEqual([]);
  await expect(refineWith({}, {feedback:'  '})).rejects.toThrow('say what the image got wrong');
  await expect(refineWith('not json')).rejects.toThrow('valid translator JSON');
  await expect(refineWith({}, {tags:['(trap:9)']})).rejects.toThrow('between 0.1 and 3');
  const offline=await refineWith({add:[{tag:'purple_eyes',why:'x'}]},{},{...dictionary,resolve:async()=>{throw new Error('offline');}});
  expect(offline.result.proposals).toEqual([]);expect(offline.result.notices.join(' ')).toContain('tag service was unavailable');
});
test('Lumi Studio sheet: fields the character editor takes, with phrases only for what tags do not say',async()=> {
  const fixture=cases.find(c=>c.name.startsWith('type tags'))!;
  const {result}=await run(fixture.source,{traits:fixture.traits},{drop:[],captions:{},sheet:{
    subject:'Adult male android.',
    character:['Short hair','engineered hourglass silhouette, narrow shoulders','He has pale polymer skin.','silver_hair','a 99cm waist','x'.repeat(81),'very narrow waist','wide flared hips','choppy silver-white hair','a','b','c'],
    outfit:['sheer black thigh-high stockings','no shoes'],
  }},{scope:'character',notes:'Weight trap at 1.4.'});
  expect(result.sheet).toEqual({
    countTag:'1boy',subject:'adult male android',always:'android, trap',
    // Only two phrases, for the face and head; figure words stay out.
    appearance:'wide hips, silver hair, short hair, pale polymer skin, choppy silver-white hair',
    // Whole-garment phrases replace the bare tags they cover.
    outfit:'sheer black thigh-high stockings, no shoes',anatomy:'',moss:'',attitude:'',
  });
  // The sheet does not depend on the Include choice, and never carries solo or scene detail.
  expect((await run(fixture.source,{traits:fixture.traits},{},{scope:'scene'})).result.sheet).toEqual({countTag:'1boy',subject:'',always:'android, trap',appearance:'wide hips, silver hair, short hair',outfit:'thighhighs, black thighhighs, no shoes',anatomy:'',moss:'',attitude:''});
  const weighted=await run('He is a femboy with silver hair.',{traits:[{id:'1',group:'subject',evidence:'femboy',tags:['1boy','(trap:1.4)'],detail:'A feminine young man'}]},{},{notes:'Weight trap at 1.4.'});
  expect(weighted.result.sheet.always).toBe('(trap:1.4)');expect(weighted.result.sheet.countTag).toBe('1boy');
});
test('sheet fields take the same tag edits as the tags box',()=> {
  const changes=[{kind:'remove',tag:'blue_eyes'},{kind:'weight',tag:'silver_hair',weight:1.5},{kind:'weight',tag:'trap',weight:1},{kind:'add',tag:'panel_lines'},{kind:'caption'}];
  expect(editList('silver hair, Blue Eyes, (trap:1.4), choppy silver-white hair',changes,true)).toBe('(silver hair:1.5), trap, choppy silver-white hair, panel lines');
  expect(editList('thighhighs',changes)).toBe('thighhighs');expect(editList('',changes)).toBe('');
});
test('gaps: missing anchors come from plain checks, vague traits from review, and neither changes the output',async()=> {
  const narrated=cases.find(c=>c.name.includes('character only'))!;
  expect((await run(narrated.source,{traits:narrated.traits},{})).result.gaps).toEqual([]);
  const traits=[{id:'s',group:'subject',evidence:'She',tags:['1girl'],detail:'A woman'},{id:'h',group:'hair',evidence:'near-black hair',tags:['black_hair'],detail:'Near-black hair'},{id:'l',group:'face',evidence:'gradient lips',tags:[],detail:'Full gradient lips'},{id:'m',group:'moment',evidence:'dark eyes',tags:[],detail:'Dark, tired eyes'}];
  const source='She has near-black hair, gradient lips and dark eyes.';
  const plain=await run(source,{traits},{});
  const flagged=await run(source,{traits},{vague:[{traitId:'l',what:'lips',why:'a gradient is named but no colours'},{traitId:'m',what:'eyes',why:'scene trait'},{traitId:'nope',what:'x',why:'y'},{traitId:'l',what:'lips',why:'again'}]});
  expect(flagged.result.gaps).toEqual([
    {kind:'missing',what:'hair length',note:'The image model will pick one, and not the same one each time.'},
    {kind:'missing',what:'eye colour',note:'The image model will pick one, and not the same one each time.'},
    {kind:'vague',what:'lips',note:'a gradient is named but no colours'}]);
  expect(flagged.result.prompt).toBe(plain.result.prompt);expect(flagged.result.sheet).toEqual(plain.result.sheet);expect(flagged.result.issues).toEqual([]);
  // A colour or length stated only in words counts, as does one supplied through Known facts.
  const worded=await run('Lavender hair cropped at the chin. Amber eyes.',{traits:[{id:'h',group:'hair',evidence:'Lavender hair cropped at the chin.',tags:[],detail:'Lavender hair cropped at the chin'},{id:'e',group:'face',evidence:'Amber eyes.',tags:[],detail:'Amber eyes'}]},{});
  expect(worded.result.gaps.map(g=>g.what)).toEqual(['man, woman or other']);
  const bald=await run('A bald man with a scarred jaw.',{traits:[{id:'s',group:'subject',evidence:'A bald man',tags:['1boy','bald'],detail:'A bald man'}]},{});
  expect(bald.result.gaps.map(g=>g.what)).toEqual(['eye colour']);
});
test('1other is flagged for a second look, never silently changed',async()=> {
  const {result}=await run('The android has silver hair cut short and amber eyes.',{traits:[{id:'s',group:'subject',evidence:'The android',tags:['1other','android'],detail:'An android'},{id:'h',group:'hair',evidence:'silver hair cut short',tags:['silver_hair','short_hair'],detail:'Short silver hair'},{id:'e',group:'face',evidence:'amber eyes',tags:[],detail:'Amber eyes'}]},{});
  expect(result.sheet.countTag).toBe('1other');expect(result.gaps).toEqual([{kind:'vague',what:'man, woman or other',note:expect.stringContaining('1boy or 1girl')}]);
});
test('a guess the boorus lack is kept as plain words in the sheet, not lost',async()=> {
  const traits=[{id:'s',group:'subject',evidence:'He',tags:['1boy','synthetic_humanoid'],detail:'A synthetic man'},
    {id:'h',group:'hair',evidence:'silver hair',tags:['silver_hair','short_hair'],detail:'Short silver hair'},
    {id:'e',group:'face',evidence:'violet eyes',tags:['violet_eyes'],detail:'Violet eyes'},
    {id:'k',group:'body',evidence:'porcelain skin',tags:['porcelain_skin'],detail:'Porcelain skin'},
    {id:'m',group:'moment',evidence:'overheating',tags:['overheating'],detail:'Overheating'},
    {id:'o',group:'outfit',evidence:'a maid collar',tags:['maid_collar'],detail:'A maid collar'}];
  const live=new Set(['1boy','short_hair']);
  const dict={...dictionary,resolve:async(name:string)=>live.has(name)?dictionary.resolve(name,signal()):null};
  const {result}=await run('He has silver hair, violet eyes, porcelain skin, a maid collar, overheating.',{traits},{sheet:{character:['choppy silver hair cut short','violet eyes']}},undefined,dict);
  expect(result.sheet.always).toBe('synthetic humanoid');expect(result.sheet.outfit).toBe('maid collar');
  // "silver hair" is inside the reviewer's longer phrase, so it is not repeated; "violet eyes" appears once.
  expect(result.sheet.appearance).toBe('short hair, porcelain skin, violet eyes, choppy silver hair cut short');
  expect(result.tags.map(t=>t.name)).toEqual(['1boy','short_hair']);expect(result.prompt).not.toContain('violet');
  expect(result.notices).toContain('“silver_hair” is not a live booru tag, so the sheet keeps it as the plain words “silver hair”.');
  expect(result.notices).toContain('“overheating” is not a live booru tag and was left out.');
  expect(result.gaps.map(g=>g.what)).toEqual([]);
});
test('refine never drops a defining tag unless the feedback names it, and passes the lock to the model',async()=> {
  const response={reply:'Android is diluted.',remove:[{tag:'trap',why:'pulls toward human'},{tag:'blue_eyes',why:'wrong colour'}],weight:[{tag:'android',weight:1.4,why:'weak'}],add:[],caption:null};
  const {result,inputs}=await refineWith(response,{tags:['1boy','android','trap','blue_eyes'],locked:['android','trap'],feedback:'Android features are weak.'});
  expect(JSON.parse(inputs[0]).locked).toEqual(['android','trap']);
  expect(result.proposals.map(p=>[p.kind,p.tag])).toEqual([['remove','blue_eyes'],['weight','android']]);
  expect(result.notices.join(' ')).toContain('A suggestion to remove “trap” was set aside');
  const named=await refineWith(response,{tags:['1boy','android','trap'],locked:['android','trap'],feedback:'Drop the trap look, he should read as a plain android.'});
  expect(named.result.proposals.map(p=>[p.kind,p.tag])).toEqual([['remove','trap'],['weight','android']]);
});
test('Known facts close a gap even when the model files the fact under the wrong group',async()=> {
  const traits=[{id:'s',group:'subject',evidence:'He is a massive man',tags:['1boy'],detail:'A massive man'},{id:'k',group:'subject',evidence:'brown hair, blue eyes',tags:[],detail:'Brown hair and blue eyes'}];
  const without=await run('He is a massive man.',{traits:[traits[0]]},{});
  expect(without.result.gaps.map(g=>g.what)).toEqual(['hair colour','hair length','eye colour']);
  const withFacts=await run('He is a massive man.',{traits},{},{stated:'short messy brown hair, blue eyes'});
  expect(withFacts.result.gaps).toEqual([]);
});
test('an unusual height becomes a tall tag; ordinary, mixed and absent heights add nothing',async()=> {
  expect(heightCm('24 years old, 6\'8" (203 cm), 285 lbs')).toBe(203);expect(heightCm('6 ft 2')).toBe(188);expect(heightCm('5\'4", petite')).toBe(163);
  expect(heightCm('180 cm, though her sister is 5\'1"')).toBe('mixed');expect(heightCm('a 9.6 inch blade, size-15 trainers')).toBeNull();
  const man=[{id:'s',group:'subject',evidence:'Jason Slatz',tags:['1boy'],detail:'A 24-year-old man'},{id:'b',group:'body',evidence:'Broad chest',tags:['broad_shoulders','muscular_male'],detail:'A broad chest'}];
  const source='Jason Slatz, 6\'8" (203 cm). Broad chest.';
  const {result}=await run(source,{traits:man},{});
  expect(result.sheet.appearance).toBe('broad shoulders, (toned male:1.3), tall male, very tall');expect(result.tags.map(t=>t.name)).toContain('tall_male');
  expect(result.notices).toContain('A height of 203 cm was converted to tall_male and “very tall”.');
  const woman=await run('She is 5\'11".',{traits:[{id:'s',group:'subject',evidence:'She',tags:['1girl'],detail:'A woman'}]},{});
  expect(woman.result.tags.map(t=>t.name)).toEqual(['1girl','tall_female']);expect(woman.result.sheet.appearance).toBe('');
  expect((await run('Jason Slatz is 5\'9". Broad chest.',{traits:man},{})).result.tags.map(t=>t.name)).not.toContain('tall_male');
});
test('explicit anatomy goes to its own sheet field and never into the saved look or a character-only prompt',async()=> {
  const traits=[{id:'s',group:'subject',evidence:'the man',tags:['1boy'],detail:'A man'},{id:'b',group:'body',evidence:'Broad chest',tags:['muscular_male'],detail:'A broad chest'},
    {id:'a',group:'anatomy',evidence:'packing',tags:['large_penis'],detail:'Large genitals'},{id:'h',group:'hair',evidence:'brown hair',tags:['brown_hair','short_hair'],detail:'Short brown hair'},{id:'e',group:'face',evidence:'blue eyes',tags:['blue_eyes'],detail:'Blue eyes'}];
  const {result}=await run('the man. Broad chest, packing, short brown hair, blue eyes.',{traits},{sheet:{anatomy:['uncut']}});
  expect(result.sheet.anatomy).toBe('large penis, uncut');expect(result.sheet.appearance).not.toContain('penis');
  expect(result.prompt).not.toContain('penis');expect(result.views.outfit.prompt).not.toContain('penis');expect(result.views.scene.prompt).toContain('large penis');
  expect(result.gaps).toEqual([]);
});
test('quality prefix joins the tag line, or stands alone when there are no tags',()=> {
  expect(withQuality('red hair\n\nShort red hair.','masterpiece, score_9, ',true)).toBe('masterpiece, score_9, red hair\n\nShort red hair.');
  expect(withQuality('Short red hair.','masterpiece',false)).toBe('masterpiece\n\nShort red hair.');
  expect(withQuality('red hair','  ',true)).toBe('red hair');expect(withQuality('','masterpiece',false)).toBe('masterpiece');
});
test('a character name is taken from a heading line only when it looks like one',()=> {
  expect(nameFrom('Jason Slatz — physical description:\nAbsolute unit.')).toBe('Jason Slatz');
  expect(nameFrom('\n**Elys-04** — physical description:')).toBe('Elys-04');
  expect(nameFrom('Mei Tanaka — 21, college junior')).toBe('Mei Tanaka');
  expect(nameFrom('Slender synthetic frame, 175 cm')).toBe('');expect(nameFrom('She is short and blonde.')).toBe('');expect(nameFrom('')).toBe('');
});
test('refine passes recent history to the model, trimmed and cleaned',async()=> {
  const many=Array.from({length:10},(_,i)=>({feedback:`round ${i}`,applied:[`weight (x:1.${i})`],declined:[]}));
  const {inputs}=await refineWith({reply:'ok'},{history:[...many,{feedback:'',applied:[],declined:[]},{nonsense:true} as never]});
  const sent=JSON.parse(inputs[0]).history;
  expect(sent.length).toBe(6);expect(sent[0].feedback).toBe('round 4');expect(sent[5].feedback).toBe('round 9');
  expect((await refineWith({reply:'ok'})).inputs[0]).not.toContain('history');
});
test('a translation reports where its time went',async()=> {
  const {result}=await run('red hair',hair,{});
  expect(result.timing.total).toBeGreaterThanOrEqual(result.timing.model);expect(result.timing.lookups).toBeGreaterThanOrEqual(0);
});
test('a sheet keeps near-duplicates down and never carries layout tags',async()=> {
  const source='Riley wears round black-framed glasses, has a few ear piercings and pink tips on her dark hair.';
  const t=(id:string,group:string,evidence:string,tags:string[])=>({id,group,evidence,tags,detail:evidence});
  const {result}=await run(source,{traits:[
    t('1','subject','Riley',['1girl','multiple_views']),
    t('2','face','round black-framed glasses',['glasses','round_eyewear','black-framed_eyewear']),
    t('3','face','a few ear piercings',['piercing','ear_piercing']),
    t('4','hair','pink tips on her dark hair',['black_hair','colored_tips']),
  ]},{drop:[],captions:{character:'A woman with dark hair and pink tips.'},issues:[],
    sheet:{subject:'adult woman',character:['thin round black glasses','pink hair tips','multiple small ear piercings','dark roots']}});
  const tags=result.views.outfit.tags.map(r=>r.name);
  expect(tags).not.toContain('glasses');expect(tags).not.toContain('piercing');expect(tags).not.toContain('multiple_views');
  expect(tags).toEqual(expect.arrayContaining(['round_eyewear','black-framed_eyewear','ear_piercing','colored_tips']));
  // A tagged item keeps a phrase only for a colour its tags lack: pink tips stay, the glasses and piercings phrases go.
  expect(result.sheet.appearance).toBe('black hair, colored tips, round eyewear, black-framed eyewear, ear piercing, pink hair tips, dark roots');
});
test('Refine never offers a layout tag',async()=> {
  const engine=new Translator(async()=>JSON.stringify({reply:'Try a sheet.',add:[{tag:'multiple_views',why:'x'},{tag:'freckles',why:'missing'}],remove:[],weight:[],caption:null}),dictionary);
  const out=await engine.refine({tags:['1girl','black_hair'],caption:'',feedback:'two of her appear'},signal(),'model');
  expect(out.proposals.map(p=>p.tag)).toEqual(['freckles']);expect(out.notices.join(' ')).toContain('“multiple_views” was not offered');
});
test('tags the notes ask for are kept as written: an alias is not merged, the review cannot drop them, and they are labelled',async()=> {
  // otoko_no_ko is a Danbooru alias of trap; one-word "plain" is not a live tag at all.
  const aliased:TagDictionary={resolve:async name=>name==='otoko_no_ko'||name==='trap'?{name:'trap',source:'Danbooru',count:10,wiki:'Definition of trap',url:'https://danbooru.donmai.us/wiki_pages/trap',...(name!=='trap'?{aliasFrom:name}:{})}:name==='femboy_pose'?null:{name,source:'Danbooru',count:10,wiki:`Definition of ${name}`,url:'https://danbooru.donmai.us/wiki_pages/'+name},search:async()=>[]};
  const notes='Femboys: weight trap at 1.4 and add otoko no ko and femboy pose.';
  const source='Rory, a pretty boy with brown curls.';
  const {result}=await run(source,{traits:[
    {id:'t1',group:'subject',evidence:'a pretty boy',tags:['1boy','trap'],detail:'A pretty boy'},
    {id:'t2',group:'subject',evidence:'Femboys: weight trap at 1.4 and add otoko no ko',tags:['(trap:1.4)','otoko_no_ko','femboy_pose'],detail:'A femboy'},
    {id:'t3',group:'hair',evidence:'brown curls',tags:['brown_hair','curly_hair'],detail:'Brown curls'},
  ]},{drop:['otoko_no_ko','trap'],captions:{character:'A pretty boy with brown curls.'},issues:[]},{notes},aliased);
  const rows=result.views.character.tags;
  expect(rows.map(r=>formatWeighted(r))).toEqual(['1boy','(trap:1.4)','otoko_no_ko','femboy_pose','brown_hair','curly_hair']);
  expect(rows.filter(r=>r.source==='Notes').map(r=>r.name)).toEqual(['trap','otoko_no_ko','femboy_pose']);
  expect(result.sheet.always).toBe('(trap:1.4), otoko no ko, femboy pose');
});
test('Refine keeps the tags the notes ask for, in the notes’ spelling',async()=> {
  const engine=new Translator(async()=>JSON.stringify({reply:'x',remove:[{tag:'otoko_no_ko',why:'same as trap'},{tag:'blush',why:'x'}],add:[{tag:'otoko_no_ko',why:''}],weight:[],caption:null}),
    {resolve:async name=>({name:name==='otoko_no_ko'?'trap':name,source:'Danbooru',count:5,wiki:'w',url:'u'}),search:async()=>[]});
  const out=await engine.refine({tags:['trap','otoko_no_ko','blush'],caption:'',feedback:'looks too girly',notes:'Femboys: add otoko no ko.'},signal(),'model');
  expect(out.proposals.map(p=>`${p.kind} ${p.tag}`)).toEqual(['remove blush']);
  expect(out.notices.join(' ')).toContain('“otoko no ko” was set aside: your notes ask for it.');
  const fresh=await new Translator(async()=>JSON.stringify({reply:'x',remove:[],add:[{tag:'otoko_no_ko',why:''}],weight:[],caption:null}),
    {resolve:async name=>({name:'trap',source:'Danbooru',count:5,wiki:'w',url:'u',aliasFrom:name}),search:async()=>[]}).refine({tags:['trap'],caption:'',feedback:'x',notes:'Femboys: add otoko_no_ko.'},signal(),'model');
  expect(fresh.proposals.map(p=>`${p.kind} ${p.tag} ${p.why}`)).toEqual(['add otoko_no_ko from your notes']);
});
test('the MOSS description is plain, starts in lower case for “Name, …”, and never carries explicit words',async()=> {
  const source='Rory, 19, a pretty boy with honey-brown curls, hazel eyes and a soft chest with rosy nipples.';
  const traits={traits:[{id:'t1',group:'subject',evidence:'Rory, 19, a pretty boy',tags:['1boy','trap'],detail:'A 19-year-old pretty boy'},{id:'t2',group:'hair',evidence:'honey-brown curls',tags:['brown_hair','curly_hair'],detail:'Honey-brown curls'}]};
  const ask=(moss:string)=>run(source,traits,{drop:[],captions:{character:'A pretty boy.'},issues:[],moss}).then(r=>r.result);
  const clean=await ask('A 19-year-old feminine-looking young man with a soft, pretty face, messy honey-brown curls and big hazel eyes.');
  expect(clean.sheet.moss).toBe('a 19-year-old feminine-looking young man with a soft, pretty face, messy honey-brown curls and big hazel eyes.');
  const explicit=await ask('A 19-year-old feminine-looking young man with honey-brown curls, hazel eyes, rosy nipples. His smooth body is naked.');
  expect(explicit.sheet.moss).toBe('a 19-year-old feminine-looking young man with honey-brown curls, hazel eyes.');
  expect(explicit.notices.join(' ')).toContain('Explicit words were left out of the MOSS description');
  // A number the description never gave means the model invented something; nothing is better than that.
  expect((await ask('A 25-year-old young man with brown curls.')).sheet.moss).toBe('');
  expect((await ask('')).sheet.moss).toBe('');
});
test('refine never offers a tag-for-same-words swap as a bare removal',async()=> {
  const {result}=await refineWith({reply:'Swapped for a phrase.',remove:[{tag:'bright_hazel_eyes',why:'not a real tag'}],add:[],weight:[],phrases:[{phrase:'bright hazel eyes',why:'states eye colour'},{phrase:'long hair',why:'already a tag'}]},
    {tags:['1girl','bright_hazel_eyes','long_hair'],feedback:'Not a lot of face tags.'});
  expect(result.proposals).toEqual([]);
  expect(result.notices.join(' ')).toContain('“bright hazel eyes” stays as it is');
});
test('a face the description leaves open is picked once, grounded in the picks, and attitude comes along',async()=> {
  const added='She has blunt bangs that stop at her eyebrows. Her eyes turn up at the outer corners. She has a wide smile.';
  const {result,inputs}=await run('Dina has black hair. She is teasing and loves being looked at.',{added,attitude:'Teasing, Confident; hand on hip!',traits:[
    {id:'1',group:'hair',evidence:'black hair',tags:['black_hair'],detail:'Black hair'},
    {id:'2',group:'hair',evidence:'blunt bangs that stop at her eyebrows',tags:['blunt_bangs'],detail:'Blunt bangs'},
    {id:'3',group:'face',evidence:'eyes turn up at the outer corners',tags:['tsurime'],detail:'Upturned eyes'}]},{drop:[],captions:{}},
    {pick:true,others:[{name:'Katy',description:'Katy has side-swept bangs.'}]});
  const sent=JSON.parse(inputs[0]);expect(sent.pick).toBe(true);expect(sent.others).toEqual([{name:'Katy',description:'Katy has side-swept bangs.'}]);
  // An expression is never part of a lasting face.
  expect(result.added).toBe('She has blunt bangs that stop at her eyebrows. Her eyes turn up at the outer corners.');
  expect(result.sheet.appearance).toBe('black hair, blunt bangs, tsurime');
  expect(result.sheet.attitude).toBe('teasing, confident, hand on hip');
  // No picks unless asked, and never a second set for a description that already carries them.
  const off=await run('Dina has black hair.',{added,traits:[{id:'1',group:'hair',evidence:'black hair',tags:['black_hair'],detail:'Black hair'}]},{drop:[],captions:{}});
  expect(JSON.parse(off.inputs[0]).pick).toBeUndefined();expect(off.result.added).toBe('');
  const again=await run(`Dina has black hair.\n\nAdded by LumiCast: ${added}`,{added:'She has freckles.',traits:[{id:'1',group:'hair',evidence:'black hair',tags:['black_hair'],detail:'Black hair'}]},{drop:[],captions:{}},{pick:true});
  expect(JSON.parse(again.inputs[0]).pick).toBeUndefined();expect(again.result.added).toBe('');
});
test('picked faces stay natural: nothing loud, nothing about the body, no numbers',()=> {
  expect(cleanAdded('Added by LumiCast: She has a straight, narrow nose. She wears clown face paint. Her hips are wide. Her eyes glow red. She has 3 freckles. He has heavy, low eyebrows.'))
    .toBe('She has a straight, narrow nose. He has heavy, low eyebrows.');
  expect(cleanAdded(42)).toBe('');expect(cleanAttitude('Gruff, watchful,, gruff, protective')).toBe('gruff, watchful, protective');
});
test('the body stays lean: slim words go beside a full figure, large becomes medium at 1.3, four figure tags at most',()=> {
  const rows=['1girl','slim','curvy','narrow_waist','large_breasts','wide_hips','thick_thighs','huge_ass','black_hair','pale_skin'].map(name=>({name} as {name:string;weight?:number}));
  const lean=leanBody(rows,()=>false);
  expect(lean.rows.map(r=>r.weight?`${r.name}:${r.weight}`:r.name)).toEqual(['1girl','curvy','medium_breasts:1.3','wide_hips','thick_thighs','black_hair','pale_skin']);
  expect(lean.removed).toEqual(['slim','narrow_waist','huge_ass']);expect(lean.resized).toBe(true);
  // The user's own tags are never touched, and a weight they gave stays.
  const mine=leanBody([{name:'slim'},{name:'curvy'},{name:'large_breasts',weight:1.2}],r=>r.name==='slim');
  expect(mine.rows.map(r=>r.name)).toEqual(['slim','curvy','large_breasts']);
});
test('every size ladder steps down once at 1.3, but only to a step the tag service confirms',async()=> {
  const body={id:'b',group:'body',evidence:'huge chest, big rear, heavy muscle',tags:['huge_breasts','huge_ass','muscular_female'],detail:'x'};
  const known=new Set(['huge_breasts','large_breasts','huge_ass','muscular_female','toned']);
  const dict={...dictionary,resolve:async(name:string)=>known.has(name)?dictionary.resolve(name,signal()):null};
  const {result}=await run('A huge chest, big rear, heavy muscle.',{traits:[body]},{drop:[],captions:{}},{},dict);
  // large_ass is not a live tag here, so huge_ass stays as written.
  expect(result.sheet.appearance).toBe('(large breasts:1.3), huge ass, (toned:1.3)');
  expect(result.notices.join(' ')).toContain('huge breasts → large breasts, muscular female → toned');
  // Without a lookup, only the step that was tested on real pictures is known.
  expect(leanBody([{name:'huge_breasts'},{name:'large_breasts'}],()=>false).rows.map(r=>r.name)).toEqual(['huge_breasts','medium_breasts']);
});
test('face-part-only tags go, body hair keeps one tag, vague phrases go',async()=> {
  const rows=['toned_male','chest_hair','navel_hair','arm_hair','leg_hair','eyelashes','lips','thick_eyebrows','green_eyes'].map(name=>({name}));
  const lean=leanBody(rows,()=>false);
  expect(lean.rows.map(r=>r.name)).toEqual(['toned_male','chest_hair','thick_eyebrows','green_eyes']);
  expect(lean.removed).toEqual(['navel_hair','arm_hair','leg_hair','eyelashes','lips']);
  // The user's own tags stay, even part-only ones.
  expect(leanBody([{name:'lips'},{name:'arm_hair'},{name:'leg_hair'}],r=>r.name!=='leg_hair').rows.map(r=>r.name)).toEqual(['lips','arm_hair']);
  const face={id:'f',group:'face',evidence:'Thick lashes, full lips, green eyes',tags:['eyelashes','lips','green_eyes'],detail:'x'};
  const {result}=await run('Thick lashes, full lips, green eyes.',{traits:[face]},{drop:[],captions:{},sheet:{character:['straight solid nose','square jaw']}});
  expect(result.sheet.appearance).toBe('green eyes, square jaw');
  expect(result.notices.join(' ')).toContain('Left out: eyelashes, lips.');
});
test('a known character leans on the name and series tags: no face picks, no rebuilt look, notes kept',async()=> {
  const hair={id:'1',group:'hair',evidence:'white hair in twintails',tags:['white_hair','twintails'],detail:'x'};
  const known=async(names:string[],context:string)=>names.includes('Frieren')&&/frieren/i.test(context)?{tag:'frieren',series:'sousou_no_frieren'}:null;
  const {result,inputs}=await run('Frieren\nShe has white hair in twintails.',{traits:[hair],added:'She has blunt bangs.'},{drop:[],captions:{},sheet:{character:['pale green eyes']}},
    {pick:true,context:'Frieren: Beyond Journey’s End'},{...dictionary,known});
  expect(JSON.parse(inputs[0]).pick).toBeUndefined();expect(result.added).toBe('');
  expect(result.known).toEqual({tag:'frieren',series:'sousou_no_frieren'});
  expect(result.sheet.always.startsWith('frieren, sousou no frieren')).toBe(true);
  expect(result.sheet.appearance).toBe('');
  expect(result.notices[0]).toContain('NovelAI knows this character as frieren from sousou no frieren');
  // The description alone counts as the story's text: no chat or Story pick is needed.
  const alone=await run('Frieren\nShe has white hair in twintails.',{traits:[hair]},{drop:[],captions:{}},{},{...dictionary,known});
  expect(alone.result.known).toEqual({tag:'frieren',series:'sousou_no_frieren'});
  // An original character is built as usual, and a failed check says so instead of staying silent.
  const other=await run('Mira\nShe has white hair in twintails.',{traits:[hair]},{drop:[],captions:{}},{},{...dictionary,known});
  expect(other.result.known).toBeUndefined();expect(other.result.sheet.appearance).toBe('white hair, twintails');
  const down=await run('Mira\nShe has white hair in twintails.',{traits:[hair]},{drop:[],captions:{}},{},{...dictionary,known:async()=>{throw new Error('503');}});
  expect(down.result.notices[0]).toContain('Danbooru did not answer');
});
