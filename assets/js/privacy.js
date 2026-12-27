/*
 * The privacy text in the footer of the hub and the five property pages. Change it here, in the three languages:
 * all six pages read this file. It adds the texts 'footer.privacy' (title) and 'footer.privacy.text' to those of the page,
 * so it has to load after the page's own texts and before app.js or hub.js.
 */
(function () {
  'use strict';
  var TEXT = {
    nl: {
      title: 'Privacy',
      text: [
        '<p><strong>Wie we zijn.</strong> Home Discovery BV, Ten-Brielensteenweg 1, 7780 Komen-Waasten, ondernemingsnummer 0553.496.153. LysLiving is de merknaam die we gebruiken. U bereikt ons via <a href="mailto:cv@groupverman.com">cv@groupverman.com</a>.</p>',
        '<p><strong>Uw aanvraag.</strong> Wat u bij een aanvraag invult (contactgegevens, momenten, motivatie en het aantal personen), gebruiken we enkel om die aanvraag te beantwoorden. We verwijderen het na één jaar.</p>',
        '<p><strong>De mailinglijst.</strong> Uw e-mailadres, wat u zoekt en wat u over uw situatie schrijft, gebruiken we enkel om iets passends voor u te vinden en u te mailen, tot u zich uitschrijft. Dat kan in elke mail. Adressen die niet bevestigd zijn, verwijderen we na een week van de lijst.</p>',
        '<p><strong>Waar uw gegevens staan.</strong> De gegevens worden bewaard bij Google, en ons kantoor krijgt ze ook per mail. Mails versturen we via Google en Brevo. Formspree is enkel een reserve voor aanvragen.</p>',
        '<p><strong>Uw rechten.</strong> U kunt altijd vragen om uw gegevens in te kijken, te laten verbeteren of te laten verwijderen, via <a href="mailto:cv@groupverman.com">cv@groupverman.com</a>. U kunt ook een klacht indienen bij de Belgische Gegevensbeschermingsautoriteit.</p>'
      ]
    },
    fr: {
      title: 'Vie privée',
      text: [
        '<p><strong>Qui nous sommes.</strong> Home Discovery SRL, Chaussée de Ten-Brielen 1, 7780 Comines-Warneton, numéro d’entreprise 0553.496.153. LysLiving est le nom de marque que nous utilisons. Vous pouvez nous joindre à l’adresse <a href="mailto:cv@groupverman.com">cv@groupverman.com</a>.</p>',
        '<p><strong>Votre demande.</strong> Ce que vous indiquez dans une demande (coordonnées, moments, motivation et nombre de personnes) sert uniquement à y répondre. Nous le supprimons après un an.</p>',
        '<p><strong>La liste de diffusion.</strong> Votre adresse e-mail, ce que vous cherchez et ce que vous écrivez sur votre situation servent uniquement à trouver un bien qui vous convient et à vous écrire, jusqu’à votre désinscription. Vous pouvez vous désinscrire dans chaque e-mail. Les adresses qui ne sont pas confirmées sont supprimées de la liste après une semaine.</p>',
        '<p><strong>Où se trouvent vos données.</strong> Les données sont conservées chez Google, et notre bureau les reçoit aussi par e-mail. Les e-mails sont envoyés via Google et Brevo. Formspree ne sert que de solution de secours pour les demandes.</p>',
        '<p><strong>Vos droits.</strong> Vous pouvez à tout moment demander à consulter, corriger ou supprimer vos données, à l’adresse <a href="mailto:cv@groupverman.com">cv@groupverman.com</a>. Vous pouvez aussi introduire une plainte auprès de l’Autorité belge de protection des données.</p>'
      ]
    },
    en: {
      title: 'Privacy',
      text: [
        '<p><strong>Who we are.</strong> Home Discovery BV, Ten-Brielensteenweg 1, 7780 Komen-Waasten, company number 0553.496.153. LysLiving is the brand name we use. You can reach us at <a href="mailto:cv@groupverman.com">cv@groupverman.com</a>.</p>',
        '<p><strong>Your request.</strong> We use what you fill in for a request (contact details, moments, motivation and the number of people) only to answer it. We delete it after one year.</p>',
        '<p><strong>The mailing list.</strong> We use your email address, what you are looking for and what you write about your situation only to find something that suits you and to email you, until you unsubscribe. You can do that in every email. Addresses that aren’t confirmed are deleted from the list after a week.</p>',
        '<p><strong>Where your data is kept.</strong> The data is kept with Google, and our office also gets it by email. Emails are sent through Google and Brevo. Formspree is only a backup for requests.</p>',
        '<p><strong>Your rights.</strong> You can always ask to see, correct or delete your data, at <a href="mailto:cv@groupverman.com">cv@groupverman.com</a>. You can also complain to the Belgian Data Protection Authority.</p>'
      ]
    }
  };
  [window.HUB_I18N, window.LM_I18N, window.SP_I18N].forEach(function (texts) {
    if (texts) Object.keys(TEXT).forEach(function (l) {
      if (!texts[l]) return;
      texts[l]['footer.privacy'] = TEXT[l].title;
      texts[l]['footer.privacy.text'] = TEXT[l].text.join('');
    });
  });
})();
