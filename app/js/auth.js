/* PDC accounts live in an AWS Cognito pool. These two ids are public: pdc.tv sends them to every visitor.
   The password goes to Cognito through SRP and is never stored; the TV keeps the session it gets back. */
(function () {
  var POOL = { UserPoolId: 'eu-west-1_2FYnUAuIW', ClientId: '4jaterjghcd1c4c1jm4fdmpj8e' };
  var PREFIX = 'CognitoIdentityServiceProvider.' + POOL.ClientId + '.';
  var C = window.AmazonCognitoIdentity;
  function pool() { return new C.CognitoUserPool({ UserPoolId: POOL.UserPoolId, ClientId: POOL.ClientId, Storage: localStorage }); }
  function wipe() { Object.keys(localStorage).forEach(function (k) { if (k.indexOf(PREFIX) === 0) localStorage.removeItem(k); }); }

  function reason(e) {
    var c = (e && (e.code || e.name)) || '';
    if (c === 'NotAuthorizedException' || c === 'UserNotFoundException') return 'eCreds';
    if (c === 'PasswordResetRequiredException') return 'eReset';
    if (c === 'UserNotConfirmedException') return 'eConfirm';
    if (c === 'EXTRA') return 'eExtra';
    return 'eNet';
  }

  var asking = null;
  window.Auth = {
    signedIn: function () { return !!pool().getCurrentUser(); },
    /* Shared while it runs: two renewals at once could cancel each other. */
    session: function () {
      if (asking) return asking;
      var p = Auth._session(), clear = function () { if (asking === p) asking = null; };
      asking = p; p.then(clear, clear);
      return p;
    },
    _session: function () {
      return new Promise(function (ok, no) {
        var u = pool().getCurrentUser();
        if (!u) return ok(null);
        u.getSession(function (err, s) {
          if (err) {
            /* Only a refusal ends the session. A network failure must not sign anybody out. */
            if (err.code === 'NotAuthorizedException' || err.name === 'NotAuthorizedException' || /local storage is missing/i.test(err.message || '')) { wipe(); return ok(null); }
            var e = new Error('eNet'); e.code = 'eNet'; return no(e);
          }
          var p = s.getIdToken().payload;
          ok({ token: s.getIdToken().getJwtToken(), sub: p.sub, email: p.email, name: p.given_name || p.nickname || p.email });
        });
      });
    },
    signIn: function (email, password) {
      return new Promise(function (ok, no) {
        var u = new C.CognitoUser({ Username: email, Pool: pool(), Storage: localStorage });
        function extra() { wipe(); no({ code: 'eExtra' }); }
        u.authenticateUser(new C.AuthenticationDetails({ Username: email, Password: password }), {
          onSuccess: ok, onFailure: function (e) { no({ code: reason(e) }); },
          newPasswordRequired: function () { wipe(); no({ code: 'eReset' }); },
          mfaRequired: extra, totpRequired: extra, customChallenge: extra, mfaSetup: extra, selectMFAType: extra
        });
      });
    },
    signOut: function () { var u = pool().getCurrentUser(); if (u) u.signOut(); wipe(); }
  };
})();
