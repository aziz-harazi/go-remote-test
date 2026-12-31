// Tout le contenu d'anglais. Ajouter à la FIN des listes : la position sert d'identifiant à la progression.
// mots : anglais|français   trous : phrase|réponse|autres choix|traduction|pourquoi
// phrases : anglais|français   dialogues : question|bonne réponse|mauvaise|mauvaise|sens de la question
// lectures : texte | question | bonne réponse | mauvaise | mauvaise

export const ZONES = [
  {
    nom: "Spawn Town", sujet: "Se présenter · verbe be",
    mots: `hello|bonjour
name|nom
friend|ami
boy|garçon
girl|fille (enfant)
brother|frère
sister|sœur
mother|mère
father|père
family|famille
happy|heureux
tired|fatigué
hungry|affamé
young|jeune
old|vieux
today|aujourd'hui
country|pays
thank you|merci
please|s'il te plaît
goodbye|au revoir`,
    trous: `I ___ eleven years old.|am|is,are|J'ai onze ans.|Avec I, le verbe be devient am. Et on dit son âge avec be, pas have.
She ___ my sister.|is|am,are|C'est ma sœur.|He, she, it + is.
They ___ from London.|are|is,am|Ils viennent de Londres.|We, you, they + are.
___ you tired?|Are|Is,Am|Es-tu fatigué ?|Pour poser une question, be passe devant le sujet : Are you… ?
He ___ not happy today.|is|are,am|Il n'est pas heureux aujourd'hui.|Négation : he is not (ou he isn't).
We ___ best friends.|are|is,am|Nous sommes meilleurs amis.|We + are.
This is Tom. ___ is my brother.|He|She,It|Voici Tom. C'est mon frère.|Tom est un garçon : he.
This is Emma. ___ name is Emma.|Her|His,She|Voici Emma. Elle s'appelle Emma.|Her = son, sa, ses quand c'est à une fille. His pour un garçon.
What is ___ name?|your|you,yours|Comment t'appelles-tu ?|Your + nom = ton, ta, ton. You = tu.
Where ___ you from?|are|is,do|D'où viens-tu ?|Where are you from? est la question toute faite pour l'origine.`,
    phrases: `My name is Leo.|Je m'appelle Leo.
I am from France.|Je viens de France.
She is my little sister.|C'est ma petite sœur.
How old are you?|Quel âge as-tu ?
We are not tired.|Nous ne sommes pas fatigués.
Is he your brother?|Est-ce que c'est ton frère ?
They are my best friends.|Ce sont mes meilleurs amis.
My father is very tall.|Mon père est très grand.
Nice to meet you.|Ravi de te rencontrer.
I am hungry today.|J'ai faim aujourd'hui.`,
    dialogues: `What's your name?|I'm Alex.|I'm eleven.|I'm fine.|Comment tu t'appelles ?
How are you?|I'm fine, thank you.|I'm from Paris.|I'm a boy.|Comment vas-tu ?
How old are you?|I'm twelve.|It's Monday.|I'm hungry.|Quel âge as-tu ?
Where are you from?|I'm from Spain.|I'm at home.|Yes, I am.|D'où viens-tu ?
Is she your sister?|Yes, she is.|Yes, he is.|No, I'm not.|C'est ta sœur ?
Goodbye! See you tomorrow!|Bye! See you!|Hello! Nice to meet you.|Yes, please.|Au revoir ! À demain !`,
    lectures: `Hi! I'm Zoe. I'm twelve and I'm from Canada. My brother Max is six. He is very funny.|How old is Max?|six|twelve|eleven
Hello, squad! My name is Sam. My mother is English and my father is Italian. We are a big family.|Where is his father from?|Italy|England|Canada
This is my friend Lily. She is not happy today because she is tired and hungry.|How is Lily today?|tired|happy|old`,
  },
  {
    nom: "Loot Factory", sujet: "Objets et nombres · have got",
    mots: `backpack|sac à dos
key|clé
box|boîte
map|carte
phone|téléphone
computer|ordinateur
shoes|chaussures
hat|chapeau
shirt|chemise
gold|or
money|argent
twenty|vingt
thirty|trente
hundred|cent
big|grand
small|petit
new|nouveau
heavy|lourd
light|léger
full|plein`,
    trous: `I ___ got a new phone.|have|has,am|J'ai un nouveau téléphone.|I, you, we, they + have got.
He ___ got a blue hat.|has|have,is|Il a un chapeau bleu.|He, she, it + has got.
It is ___ old map.|an|a,some|C'est une vieille carte.|An devant un son de voyelle : an old map.
There are three ___ in the room.|boxes|box,boxs|Il y a trois boîtes dans la pièce.|Au pluriel, les mots en -x prennent -es : boxes.
___ you got a key?|Have|Has,Are|As-tu une clé ?|Question : Have you got… ?
She ___ got a computer.|hasn't|haven't,isn't|Elle n'a pas d'ordinateur.|Négation avec she : hasn't got.
___ keys are very small.|These|This,That|Ces clés sont très petites.|These + pluriel, this + singulier.
How ___ boxes have you got?|many|much,old|Combien de boîtes as-tu ?|How many + ce qu'on peut compter.
This is ___ backpack.|Tom's|Tom,Toms|C'est le sac à dos de Tom.|Possession : le nom + 's.
It is a ___ box.|big red|red big,bigs red|C'est une grande boîte rouge.|L'adjectif est avant le nom, la taille avant la couleur, et jamais de s.`,
    phrases: `I have got a green backpack.|J'ai un sac à dos vert.
Have you got a map?|As-tu une carte ?
She has got two phones.|Elle a deux téléphones.
We have not got any money.|Nous n'avons pas d'argent.
This box is very heavy.|Cette boîte est très lourde.
Where are my new shoes?|Où sont mes nouvelles chaussures ?
How much is this hat?|Combien coûte ce chapeau ?
It is a small gold key.|C'est une petite clé en or.
What colour is your shirt?|De quelle couleur est ta chemise ?
These boxes are full.|Ces boîtes sont pleines.`,
    dialogues: `Have you got a phone?|Yes, I have.|Yes, I am.|Yes, he has.|As-tu un téléphone ?
How much is this shirt?|It's twenty pounds.|It's blue.|It's a shirt.|Combien coûte cette chemise ?
What colour is your backpack?|It's black.|It's heavy.|It's my backpack.|De quelle couleur est ton sac à dos ?
Whose key is this?|It's Emma's.|It's small.|It's in the box.|À qui est cette clé ?
Is the box heavy?|No, it's very light.|No, it's red.|Yes, they are.|La boîte est-elle lourde ?
How many maps have we got?|We've got two.|We've got money.|It's a map.|Combien de cartes avons-nous ?`,
    lectures: `I have got a big backpack. In my backpack, I've got a map, two keys and an old phone. I haven't got any money.|What is NOT in the backpack?|money|a map|keys
There are thirty boxes in the factory. Twenty boxes are full, but they are too heavy for me.|How many boxes are full?|twenty|thirty|a hundred
Look! This hat is ten pounds and these shoes are forty pounds. I've got twenty pounds.|What can I buy?|the hat|the shoes|the hat and the shoes`,
  },
  {
    nom: "School Base", sujet: "École et journée · présent simple",
    mots: `school|école
teacher|professeur
book|livre
pen|stylo
homework|devoirs
lesson|leçon
question|question
answer|réponse
morning|matin
afternoon|après-midi
night|nuit
week|semaine
always|toujours
never|jamais
sometimes|parfois
to read|lire
to write|écrire
to learn|apprendre
to wake up|se réveiller
early|tôt`,
    trous: `She ___ to school by bus.|goes|go,going|Elle va à l'école en bus.|Présent simple : he, she, it + verbe + s (go → goes).
I ___ up at seven.|wake|wakes,waking|Je me réveille à sept heures.|Avec I, le verbe ne prend pas de s.
He ___ like maths.|doesn't|don't,isn't|Il n'aime pas les maths.|He, she, it + doesn't + verbe.
___ you play after school?|Do|Does,Are|Joues-tu après l'école ?|Question au présent simple : Do you + verbe… ?
___ she speak English?|Does|Do,Is|Parle-t-elle anglais ?|Avec he, she, it : Does + verbe sans s.
We have lunch ___ noon.|at|on,in|Nous déjeunons à midi.|At + une heure.
I have art ___ Monday.|on|at,in|J'ai arts plastiques le lundi.|On + un jour.
My teacher ___ gives homework.|never|don't,no|Mon professeur ne donne jamais de devoirs.|Never se place avant le verbe et suffit pour la négation.
They ___ study at night.|don't|doesn't,aren't|Ils n'étudient pas la nuit.|I, you, we, they + don't + verbe.
Tom ___ his homework every day.|does|do,make|Tom fait ses devoirs tous les jours.|On dit do homework. Avec he : does.`,
    phrases: `I go to school by bus.|Je vais à l'école en bus.
She always reads at night.|Elle lit toujours la nuit.
What time do you wake up?|À quelle heure te réveilles-tu ?
He does not like homework.|Il n'aime pas les devoirs.
We learn English at school.|Nous apprenons l'anglais à l'école.
Do you know the answer?|Connais-tu la réponse ?
My lesson starts at nine.|Ma leçon commence à neuf heures.
I never wake up early.|Je ne me réveille jamais tôt.
Where does she live?|Où habite-t-elle ?
Can I ask a question?|Puis-je poser une question ?`,
    dialogues: `What time is it?|It's half past eight.|It's Tuesday.|It's a lesson.|Quelle heure est-il ?
Do you like English?|Yes, I do.|Yes, I am.|Yes, I like.|Aimes-tu l'anglais ?
What's your favourite subject?|It's history.|It's a pen.|It's at ten.|Quelle est ta matière préférée ?
Does he play the guitar?|No, he doesn't.|No, he isn't.|No, I don't.|Joue-t-il de la guitare ?
How do you go to school?|I walk.|At eight.|Every day.|Comment vas-tu à l'école ?
Can you help me, please?|Of course!|Of course not, thank you.|You're welcome.|Peux-tu m'aider, s'il te plaît ?`,
    lectures: `Mia wakes up at half past six. She has breakfast at seven and she walks to school. She never takes the bus.|How does Mia go to school?|She walks.|By bus.|By car.
On Mondays, Jack has maths, English and sport. He loves sport but he doesn't like maths.|What does Jack love?|sport|maths|Mondays
Our teacher is great. She always answers our questions and she sometimes gives us games for homework.|What does the teacher sometimes give?|games|books|pens`,
  },
  {
    nom: "Snack Shack", sujet: "Nourriture · some, any, would like",
    mots: `bread|pain
cheese|fromage
apple|pomme
egg|œuf
chicken|poulet
fish|poisson
milk|lait
water|eau
juice|jus
potato|pomme de terre
strawberry|fraise
cake|gâteau
breakfast|petit déjeuner
lunch|déjeuner
dinner|dîner
to eat|manger
to drink|boire
to cook|cuisiner
delicious|délicieux
spicy|épicé`,
    trous: `I would ___ a burger, please.|like|likes,want|Je voudrais un burger, s'il vous plaît.|I would like (I'd like) = je voudrais. C'est la façon polie de demander.
There is ___ milk in the fridge.|some|any,many|Il y a du lait dans le frigo.|Some dans une phrase affirmative.
There isn't ___ bread.|any|some,a|Il n'y a pas de pain.|Any avec une négation.
Is there ___ juice?|any|a,many|Y a-t-il du jus ?|Any dans la plupart des questions.
How ___ water do you drink?|much|many,some|Combien d'eau bois-tu ?|How much + ce qu'on ne compte pas (water, milk, bread).
How ___ eggs do we need?|many|much,any|De combien d'œufs avons-nous besoin ?|How many + pluriel qu'on peut compter.
She ___ eating pizza.|loves|love,loving|Elle adore manger de la pizza.|She + verbe + s. Après love, on met souvent le verbe en -ing.
___ you like some cake?|Would|Do,Are|Voudrais-tu du gâteau ?|Pour proposer : Would you like some… ?
I don't like fish, ___ I like chicken.|but|because,or|Je n'aime pas le poisson, mais j'aime le poulet.|But = mais.
He eats ___ apple every day.|an|a,some|Il mange une pomme chaque jour.|An devant une voyelle : an apple.`,
    phrases: `I would like some water.|Je voudrais de l'eau.
Do you like spicy chicken?|Aimes-tu le poulet épicé ?
There is no milk.|Il n'y a pas de lait.
We need six eggs.|Nous avons besoin de six œufs.
This cake is delicious.|Ce gâteau est délicieux.
What do you want for dinner?|Que veux-tu pour le dîner ?
He never eats breakfast.|Il ne prend jamais de petit déjeuner.
Can I have an apple?|Puis-je avoir une pomme ?
My mother cooks fish on Fridays.|Ma mère cuisine du poisson le vendredi.
I am not very hungry.|Je n'ai pas très faim.`,
    dialogues: `What would you like?|A sandwich, please.|Yes, I would.|I like it.|Que voudrais-tu ?
Are you thirsty?|Yes, can I have some water?|Yes, I'd like some bread.|No, I'm not hungry.|As-tu soif ?
Would you like some cake?|No, thank you.|No, I don't.|Yes, I am.|Voudrais-tu du gâteau ?
How is your burger?|It's delicious!|It's five pounds.|It's lunch.|Comment est ton burger ?
Anything to drink?|Orange juice, please.|A potato, please.|At noon.|Quelque chose à boire ?
Here you are.|Thank you!|You are here.|I'm here.|Tiens, voilà.`,
    lectures: `Welcome to Snack Shack! Today's menu: chicken burger, five pounds. Fish and chips, seven pounds. Strawberry cake, three pounds.|How much is the cake?|three pounds|five pounds|seven pounds
Ben is hungry, but there isn't any bread or cheese. There are only two eggs and some milk.|What can Ben eat?|eggs|bread|cheese
For breakfast, I usually have an apple and some juice. On Sundays, my dad cooks eggs for everyone.|Who cooks on Sundays?|Dad|Mum|everyone`,
  },
  {
    nom: "Wild Woods", sujet: "Animaux et nature · can, comparatifs",
    mots: `bear|ours
wolf|loup
bird|oiseau
horse|cheval
snake|serpent
spider|araignée
tree|arbre
river|rivière
forest|forêt
mountain|montagne
rain|pluie
snow|neige
wind|vent
to run|courir
to swim|nager
to climb|grimper
to fly|voler
fast|rapide
dangerous|dangereux
strong|fort`,
    trous: `A bird ___ fly.|can|cans,is|Un oiseau peut voler.|Can ne change jamais : pas de s avec he, she, it.
Snakes ___ run.|can't|doesn't,isn't|Les serpents ne peuvent pas courir.|Can't = ne peut pas, ne sait pas.
A horse is ___ than a dog.|bigger|big,more big|Un cheval est plus grand qu'un chien.|Adjectif court : + er. Big double son g : bigger.
Bears are ___ dangerous than birds.|more|most,much|Les ours sont plus dangereux que les oiseaux.|Adjectif long : more + adjectif + than.
The wolf is faster ___ the bear.|than|that,as|Le loup est plus rapide que l'ours.|Comparatif + than.
This is the ___ tree in the forest.|tallest|taller,most tall|C'est l'arbre le plus grand de la forêt.|Superlatif : the + adjectif + est.
Can you ___ ?|swim|swims,swimming|Sais-tu nager ?|Après can, le verbe reste à la base.
There ___ two wolves near the river.|are|is,have|Il y a deux loups près de la rivière.|There are + pluriel.
It is ___ today. Take your coat!|snowing|snow,snowy is|Il neige aujourd'hui. Prends ton manteau !|It is + verbe en -ing pour le temps qu'il fait maintenant.
Spiders are ___ than wolves.|smaller|small,smallest|Les araignées sont plus petites que les loups.|Small → smaller than.`,
    phrases: `Bears can climb trees.|Les ours savent grimper aux arbres.
Can you swim in the river?|Peux-tu nager dans la rivière ?
A wolf is stronger than a dog.|Un loup est plus fort qu'un chien.
I cannot see the mountain.|Je ne peux pas voir la montagne.
There is a snake behind you!|Il y a un serpent derrière toi !
It is very cold today.|Il fait très froid aujourd'hui.
The forest is dangerous at night.|La forêt est dangereuse la nuit.
Horses run very fast.|Les chevaux courent très vite.
This is the highest mountain.|C'est la montagne la plus haute.
Do not go near the bear!|Ne t'approche pas de l'ours !`,
    dialogues: `Can you climb this tree?|No, I can't. It's too high.|No, I don't.|Yes, I am.|Sais-tu grimper à cet arbre ?
What's the weather like?|It's windy.|I like it.|It's a river.|Quel temps fait-il ?
Look out! A snake!|Run!|How nice to meet you.|It's raining.|Attention ! Un serpent !
Which is faster, a horse or a bear?|A horse, I think.|Yes, it is.|A tree is faster.|Lequel est le plus rapide, un cheval ou un ours ?
Are you afraid of spiders?|Yes, a little.|Yes, I can.|It's a spider.|As-tu peur des araignées ?
Where are the wolves?|Near the river.|They're strong.|At seven o'clock.|Où sont les loups ?`,
    lectures: `Warning! There are bears in this forest. Do not run and do not give them food. Stay with your group.|What must you NOT do?|run|stay with your group|read the sign
The cheetah is the fastest animal on land. It can run at one hundred kilometres an hour, but only for a short time.|What can the cheetah do?|run very fast|fly|run all day
It is cold in the mountains. There is snow on the trees and the river is frozen. The birds are not here in winter.|Which season is it?|winter|summer|spring`,
  },
  {
    nom: "Turbo Stadium", sujet: "Sports et loisirs · présent en -ing",
    mots: `team|équipe
player|joueur
game|jeu
goal|but
score|score
race|course
winner|gagnant
to win|gagner
to lose|perdre
to jump|sauter
to throw|lancer
to catch|attraper
to kick|donner un coup de pied
to watch|regarder
to listen|écouter
to dance|danser
bike|vélo
music|musique
slow|lent
ready|prêt`,
    trous: `Look! He ___ running.|is|are,does|Regarde ! Il est en train de courir.|Action en cours : be + verbe en -ing.
We are ___ football now.|playing|play,plays|Nous jouons au football maintenant.|Be + verbe en -ing pour ce qui se passe maintenant.
I ___ listening to music.|am|is,do|J'écoute de la musique.|I am + -ing.
What ___ you doing?|are|do,is|Qu'est-ce que tu fais ?|Question : What are you doing?
She ___ watching TV, she's reading.|isn't|doesn't,not|Elle ne regarde pas la télé, elle lit.|Négation : isn't / aren't + -ing.
They usually ___ on Saturdays.|play|are playing,plays|D'habitude, ils jouent le samedi.|Usually = habitude, donc présent simple.
He is ___ very fast.|swimming|swim,swiming|Il nage très vite.|Swim double son m : swimming.
Are they ___ ?|winning|win,wins|Sont-ils en train de gagner ?|Win double son n : winning.
I like ___ my bike.|riding|ride a,rides|J'aime faire du vélo.|Like + verbe en -ing. Ride perd son e : riding.
We are good ___ basketball.|at|in,of|Nous sommes bons au basket.|On dit good at.`,
    phrases: `My team is winning.|Mon équipe est en train de gagner.
What are you doing now?|Que fais-tu maintenant ?
She is not listening.|Elle n'écoute pas.
They are playing a new game.|Ils jouent à un nouveau jeu.
Who is the best player?|Qui est le meilleur joueur ?
I am riding my bike.|Je fais du vélo.
He is good at dancing.|Il est bon en danse.
Are you ready for the race?|Es-tu prêt pour la course ?
We are watching the final.|Nous regardons la finale.
Do not throw the ball!|Ne lance pas le ballon !`,
    dialogues: `What are you doing?|I'm playing a game.|I play every day.|I'm eleven.|Qu'est-ce que tu fais ?
Do you want to play with us?|Sure! I'm ready.|Yes, I'm playing it.|No, I'm not.|Tu veux jouer avec nous ?
What's the score?|Two one.|It's five o'clock.|It's a goal.|Quel est le score ?
Who's winning?|The blue team.|At the stadium.|It's a race.|Qui est en train de gagner ?
We lost the match.|Oh no! Better luck next time.|Congratulations!|You're welcome.|Nous avons perdu le match.
Are you good at swimming?|Yes, I swim every week.|Yes, I'm swimming at home.|It's a pool.|Es-tu bon en natation ?`,
    lectures: `It's the final! The red team is playing against the blue team. The score is two two. Everyone is shouting!|Who is winning?|nobody|the red team|the blue team
Kim is at the skate park. She is wearing a yellow helmet. Her brother is not skating, he is taking photos.|What is her brother doing?|He's taking photos.|He's skating.|He's wearing a helmet.
I usually play basketball on Wednesdays, but today I'm at home because it's raining. I'm listening to music.|What is he doing today?|listening to music|playing basketball|walking in the rain`,
  },
  {
    nom: "Neon City", sujet: "En ville · lieux et directions",
    mots: `street|rue
shop|magasin
bridge|pont
station|gare
hospital|hôpital
library|bibliothèque
museum|musée
airport|aéroport
corner|coin
traffic light|feu tricolore
left|gauche
right|droite
between|entre
behind|derrière
next to|à côté de
under|sous
to cross|traverser
to turn|tourner
ticket|billet
far|loin`,
    trous: `There ___ a park near my house.|is|are,has|Il y a un parc près de chez moi.|There is + singulier.
There ___ many shops here.|are|is,have|Il y a beaucoup de magasins ici.|There are + pluriel.
___ left at the corner.|Turn|Turns,Turning|Tourne à gauche au coin.|Pour donner un ordre : le verbe tout seul.
___ cross the street now!|Don't|Doesn't,Not|Ne traverse pas la rue maintenant !|Ordre négatif : Don't + verbe.
The bank is ___ the shop and the station.|between|under,next|La banque est entre le magasin et la gare.|Between … and … = entre … et …
The cat is ___ the car. I can only see its tail.|under|between,left|Le chat est sous la voiture. Je ne vois que sa queue.|Under = sous.
Go ___ the bridge and turn right.|over|on to,at|Passe sur le pont et tourne à droite.|Over = par-dessus.
How do I ___ to the museum?|get|gets,getting|Comment vais-je au musée ?|How do I get to… ? sert à demander son chemin.
Is there ___ library near here?|a|any,some|Y a-t-il une bibliothèque près d'ici ?|Is there a + singulier.
You ___ stop at the red light.|must|can to,musts|Tu dois t'arrêter au feu rouge.|Must + verbe = devoir. Must ne prend jamais de s.`,
    phrases: `Go straight and turn left.|Va tout droit et tourne à gauche.
Where is the train station?|Où est la gare ?
The museum is next to the library.|Le musée est à côté de la bibliothèque.
There are two bridges here.|Il y a deux ponts ici.
Cross the street at the corner.|Traverse la rue au coin.
You must not run here.|Tu ne dois pas courir ici.
Is it far from here?|Est-ce loin d'ici ?
I need a ticket to London.|J'ai besoin d'un billet pour Londres.
The shop is behind the hospital.|Le magasin est derrière l'hôpital.
How do I get to the airport?|Comment vais-je à l'aéroport ?`,
    dialogues: `Excuse me, where is the station?|Go straight on, then turn right.|It's a big station.|At ten o'clock.|Excusez-moi, où est la gare ?
Is it far?|No, it's five minutes away.|No, it's five pounds.|Yes, it's near.|Est-ce loin ?
Can I help you?|Yes, I'm looking for the museum.|Yes, I can.|You're welcome.|Puis-je vous aider ?
A ticket to Oxford, please.|Single or return?|Left or right?|Big or small?|Un billet pour Oxford, s'il vous plaît.
Thank you for your help!|You're welcome!|Yes, please.|Help!|Merci pour votre aide !
Where are you?|I'm next to the bridge.|I'm turning left ago.|I'm twelve.|Où es-tu ?`,
    lectures: `From the station, go straight on and cross the bridge. The museum is on your left, opposite the park.|Where is the museum?|opposite the park|in the station|on the bridge
Attention, please. The train to Brighton leaves at ten fifteen from platform four. Please have your tickets ready.|Where does the train leave from?|platform four|platform ten|platform fifteen
Neon City is great at night. There is a cinema, and there are lots of shops, but there isn't an airport.|What is NOT in Neon City?|an airport|a cinema|a shop`,
  },
  {
    nom: "Storm Peak", sujet: "Aventures · passé et futur",
    mots: `yesterday|hier
tomorrow|demain
last week|la semaine dernière
storm|tempête
danger|danger
treasure|trésor
island|île
journey|voyage
door|porte
fire|feu
to find|trouver
to build|construire
to fall|tomber
to open|ouvrir
to escape|s'échapper
to fight|se battre
to save|sauver
brave|courageux
lost|perdu
suddenly|soudain`,
    trous: `Yesterday, we ___ a treasure.|found|find,finded|Hier, nous avons trouvé un trésor.|Find est irrégulier : find → found.
She ___ the door and escaped.|opened|open,opens|Elle a ouvert la porte et s'est échappée.|Passé des verbes réguliers : + ed.
They ___ to the island last week.|went|go,goed|Ils sont allés sur l'île la semaine dernière.|Go est irrégulier : go → went.
I ___ see the storm.|didn't|don't,wasn't|Je n'ai pas vu la tempête.|Négation au passé : didn't + verbe à la base.
___ you win yesterday?|Did|Do,Were|As-tu gagné hier ?|Question au passé : Did + sujet + verbe à la base.
It ___ very cold last night.|was|were,is|Il faisait très froid la nuit dernière.|Passé de be : I, he, she, it + was.
We ___ lost in the forest.|were|was,are being|Nous étions perdus dans la forêt.|Passé de be : we, you, they + were.
Tomorrow, I am ___ to build a house.|going|go,goes|Demain, je vais construire une maison.|Projet : be going to + verbe.
She ___ a big wall yesterday.|built|build,builded|Elle a construit un grand mur hier.|Build est irrégulier : build → built.
Did he ___ his friend?|save|saved,saves|A-t-il sauvé son ami ?|Après did, le verbe revient à la base.`,
    phrases: `We found an old door.|Nous avons trouvé une vieille porte.
Did you see the storm?|As-tu vu la tempête ?
I was not afraid.|Je n'avais pas peur.
She built a bridge yesterday.|Elle a construit un pont hier.
They did not find the treasure.|Ils n'ont pas trouvé le trésor.
I am going to win tomorrow.|Je vais gagner demain.
Where did you go last week?|Où es-tu allé la semaine dernière ?
The hero saved the island.|Le héros a sauvé l'île.
We were lost on the island.|Nous étions perdus sur l'île.
What are you going to do?|Que vas-tu faire ?`,
    dialogues: `What did you do yesterday?|I played with my friends.|I'm playing with my friends.|I play every day.|Qu'as-tu fait hier ?
Were you afraid?|No, I wasn't.|No, I didn't.|No, I'm not going.|Avais-tu peur ?
What are you going to do tomorrow?|I'm going to visit London.|I visited London.|I was in London.|Que vas-tu faire demain ?
Did you find the key?|Yes, it was under the box.|Yes, I find.|No, I'm not.|As-tu trouvé la clé ?
How was your trip?|It was amazing!|It is tomorrow.|By plane.|Comment était ton voyage ?
I fell off my bike.|Oh no! Are you OK?|Well done!|Yes, please.|Je suis tombé de mon vélo.`,
    lectures: `Last night, there was a big storm. The wind was strong and an old tree fell on our house. Luckily, nobody was hurt.|What fell on the house?|a tree|the wind|the storm
Captain Nora found a map in a bottle. She went to the island and opened a small box. There was no gold, only a letter.|What was in the box?|a letter|gold|a map
Tomorrow, we are going to climb Storm Peak. We are going to leave early because the journey is long. Take some water!|Why are they going to leave early?|The journey is long.|There is a storm.|They need water.`,
  },
].map((z) => ({
  ...z,
  mots: z.mots.split("\n").map((l) => { const [en, fr] = l.split("|"); return { en, fr }; }),
  trous: z.trous.split("\n").map((l) => { const [en, bon, faux, fr, regle] = l.split("|"); return { en, bon, faux: faux.split(","), fr, regle }; }),
  phrases: z.phrases.split("\n").map((l) => { const [en, fr] = l.split("|"); return { en, fr }; }),
  dialogues: z.dialogues.split("\n").map((l) => { const [en, bon, f1, f2, fr] = l.split("|"); return { en, bon, faux: [f1, f2], fr }; }),
  lectures: z.lectures.split("\n").map((l) => { const [en, q, bon, f1, f2] = l.split("|"); return { en, q, bon, faux: [f1, f2] }; }),
}));

export const complete = (t) => t.en.replace("___", t.bon).replace(" ?", "?");
/** Nom du fichier audio d'un texte anglais. */
export const cle = (texte) => texte.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70);
/** Tous les textes à enregistrer : [clé, texte, voix]. */
export function aEnregistrer() {
  const liste = new Map();
  const noter = (texte, voix) => { if (!liste.has(cle(texte))) liste.set(cle(texte), [texte, voix]); };
  for (const z of ZONES) {
    for (const m of z.mots) noter(m.en, "f");
    for (const t of z.trous) noter(complete(t), "f");
    for (const p of z.phrases) noter(p.en, "f");
    for (const d of z.dialogues) { noter(d.en, "h"); noter(d.bon, "f"); }
    z.lectures.forEach((l, i) => noter(l.en, i % 2 ? "h" : "f"));
  }
  return [...liste].map(([c, [texte, voix]]) => [c, texte, voix]);
}
