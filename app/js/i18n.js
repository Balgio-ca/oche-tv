/* Two languages: the TV's own, unless the viewer picked one in Account. */
(function () {
  var S = {
    en: {
      search: 'Search', signIn: 'Sign in', account: 'Account', live: 'Live', liveNow: 'Live now', next: 'Up next',
      liveRow: 'Live and upcoming', cont: 'Continue watching', latest: 'Latest', watch: 'Watch live', startsAt: 'Starts {t}',
      today: 'today', tomorrow: 'tomorrow', premium: 'Subscribers', register: 'Free account', free: 'Free',
      searchHint: 'Player, tournament, year', results: '{n} videos', noResults: 'Nothing found for “{q}”. Try a player’s surname.',
      signTitle: 'Sign in with your PDC account',
      showPw: 'Show password', hidePw: 'Hide password', eMissing: 'Enter your email and your password.',
      direct: 'Your details go straight to the PDC sign-in service. The app does not keep your password.',
      email: 'Email', password: 'Password', signingIn: 'Signing in', signedIn: 'You are signed in', signedAs: 'Signed in as {n}',
      plan: 'Subscription', planYes: 'Active', planNo: 'None found. Subscribe at pdc.tv, then come back.', planUnknown: 'Could not check right now',
      signOut: 'Sign out', signOutQ: 'Sign out of this TV?', cancel: 'Cancel', back: 'Back', exitQ: 'Close Oche TV?', exit: 'Close',
      about: 'Oche TV is an independent app. It is not made or endorsed by the PDC. You need your own PDCTV subscription.',
      version: 'Version {v}', start: 'From the start', goLive: 'Go to live', commentary: 'Commentary: {v}', subs: 'Subtitles: {v}', quality: 'Quality: {v}',
      off: 'Off', on: 'On', auto: 'Auto', atLive: 'Live', behind: '{t} behind live', paused: 'Paused', retry: 'Try again',
      resumeQ: 'Continue from {t}?', resume: 'Continue', remove: 'Remove from the list',
      lang: 'Language: {v}', langQ: 'Which language should Oche TV use?', langAuto: 'Same as the TV',
      follow: 'Follow this search', unfollow: 'Stop following', followed: '“{q}” now has its own row on the home screen.', recent: 'Your searches',
      remind: 'Remind me', unremind: 'Cancel the reminder', reminder: 'Reminder', remindOn: 'You will see a message at the start if Oche TV is open.', nowOn: 'Starting now: {t}', later: 'Not now',
      eLogin: 'Sign in to watch this video.', ePremium: 'This one needs a PDCTV subscription. You can subscribe at pdc.tv.',
      eCountry: 'PDCTV does not offer this video in your country.', eBlocked: 'PDCTV has blocked this account. Contact their support at pdc.tv/help.',
      eLimit: 'Your account is already playing on too many devices. Stop one of them, then try again.',
      eNet: 'No answer from PDCTV. Check the TV’s internet connection, then try again.', eVideo: 'This video would not play.',
      eCreds: 'That email or password is not right.', eReset: 'PDC wants you to reset your password. Do it at pdc.tv, then sign in here.',
      eConfirm: 'This account is not verified yet. Finish at pdc.tv, then sign in here.', eExtra: 'This account needs an extra sign-in step that the app does not support.'
    },
    fr: {
      search: 'Recherche', signIn: 'Se connecter', account: 'Compte', live: 'En direct', liveNow: 'En direct', next: 'À venir',
      liveRow: 'En direct et à venir', cont: 'Reprendre', latest: 'Nouveautés', watch: 'Regarder en direct', startsAt: 'Début {t}',
      today: 'aujourd’hui', tomorrow: 'demain', premium: 'Abonnés', register: 'Compte gratuit', free: 'Gratuit',
      searchHint: 'Joueur, tournoi, année', results: '{n} vidéos', noResults: 'Aucun résultat pour « {q} ». Essayez le nom de famille d’un joueur.',
      signTitle: 'Connectez-vous avec votre compte PDC',
      showPw: 'Afficher le mot de passe', hidePw: 'Masquer le mot de passe', eMissing: 'Entrez votre courriel et votre mot de passe.',
      direct: 'Vos informations vont directement au service de connexion de la PDC. L’application ne garde pas votre mot de passe.',
      email: 'Courriel', password: 'Mot de passe', signingIn: 'Connexion en cours', signedIn: 'Vous êtes connecté', signedAs: 'Compte : {n}',
      plan: 'Abonnement', planYes: 'Actif', planNo: 'Aucun abonnement trouvé. Abonnez-vous sur pdc.tv, puis revenez ici.', planUnknown: 'Vérification impossible pour le moment',
      signOut: 'Se déconnecter', signOutQ: 'Déconnecter cette télé ?', cancel: 'Annuler', back: 'Retour', exitQ: 'Fermer Oche TV ?', exit: 'Fermer',
      about: 'Oche TV est une application indépendante, sans lien avec la PDC. Vous devez avoir votre propre abonnement PDCTV.',
      version: 'Version {v}', start: 'Depuis le début', goLive: 'Aller au direct', commentary: 'Commentaires : {v}', subs: 'Sous-titres : {v}', quality: 'Qualité : {v}',
      off: 'Non', on: 'Oui', auto: 'Auto', atLive: 'En direct', behind: '{t} de retard sur le direct', paused: 'En pause', retry: 'Réessayer',
      resumeQ: 'Reprendre à {t} ?', resume: 'Reprendre', remove: 'Retirer de la liste',
      lang: 'Langue : {v}', langQ: 'Dans quelle langue afficher Oche TV ?', langAuto: 'Celle de la télé',
      follow: 'Suivre cette recherche', unfollow: 'Ne plus suivre', followed: '« {q} » a maintenant sa rangée à l’accueil.', recent: 'Vos recherches',
      remind: 'Me le rappeler', unremind: 'Annuler le rappel', reminder: 'Rappel', remindOn: 'Un message s’affichera au début si Oche TV est ouverte.', nowOn: 'Ça commence : {t}', later: 'Plus tard',
      eLogin: 'Connectez-vous pour regarder cette vidéo.', ePremium: 'Cette vidéo demande un abonnement PDCTV, offert sur pdc.tv.',
      eCountry: 'PDCTV n’offre pas cette vidéo dans votre pays.', eBlocked: 'PDCTV a bloqué ce compte. Écrivez à leur soutien : pdc.tv/help.',
      eLimit: 'Votre compte joue déjà sur trop d’appareils. Arrêtez-en un, puis réessayez.',
      eNet: 'PDCTV ne répond pas. Vérifiez la connexion Internet de la télé, puis réessayez.', eVideo: 'La lecture de cette vidéo a échoué.',
      eCreds: 'Le courriel ou le mot de passe est incorrect.', eReset: 'PDC demande un nouveau mot de passe. Changez-le sur pdc.tv, puis connectez-vous ici.',
      eConfirm: 'Ce compte n’est pas encore vérifié. Terminez l’inscription sur pdc.tv, puis connectez-vous ici.', eExtra: 'Ce compte demande une étape de connexion que l’application ne gère pas.'
    }
  };
  /* PDC writes these in English only. */
  var FR = {
    'highlights': 'Faits saillants', 'full replays': 'Reprises complètes', 'nine dart finishes': 'Parties en neuf fléchettes', 'interviews': 'Entrevues',
    'classic matches': 'Matchs classiques', 'special features': 'Reportages', 'featured': 'À la une',
    'english': 'anglais', 'french': 'français', 'italian': 'italien', 'spanish': 'espagnol', 'german': 'allemand', 'dutch': 'néerlandais'
  };
  var lang;
  function pick() {
    var tv = (typeof navigator !== 'undefined' && navigator.language) || '', own = '', was = lang + t.locale;
    try { own = localStorage.getItem('oche.lang') || ''; } catch (e) { /* tests */ }
    if (!S[own]) own = '';
    lang = own || (/^fr/i.test(tv) ? 'fr' : 'en');
    /* Dates follow the language on screen: a German TV shows English text, so English dates. */
    t.own = own; t.lang = lang; t.locale = tv.slice(0, 2).toLowerCase() === lang ? tv : lang === 'fr' ? 'fr-CA' : 'en-GB';
    return was !== lang + t.locale;
  }
  function t(k, v) {
    return (S[lang][k] || S.en[k] || k).replace(/\{(\w)\}/g, function (_, x) { return v && v[x] !== undefined ? v[x] : ''; });
  }
  t.word = function (n) { return (lang === 'fr' && FR[String(n).toLowerCase().replace(/[^a-z]+/g, ' ').trim()]) || n; };
  t.title = function (s) {
    return lang !== 'fr' ? s : s.replace(/\bDay (\d+)/g, 'Jour $1').replace(/\bMorning Session\b/i, 'Séance du matin')
      .replace(/\bAfternoon Session\b/i, 'Séance de l’après-midi').replace(/\bEvening Session\b/i, 'Séance du soir');
  };
  t.set = pick; t.all = S; pick();
  if (typeof module === 'object') module.exports = t; else window.T = t;
})();
