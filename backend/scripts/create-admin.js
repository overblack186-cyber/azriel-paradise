/**
 * scripts/create-admin.js
 * ----------------------------------------------------------------------------
 * Cree (ou met a jour) le compte administrateur. C'est le SEUL moyen de donner
 * le role admin : aucune route HTTP ne le permet.
 *
 * Utilisation (PowerShell) :
 *   $env:ADMIN_EMAIL="votre@email.com"; npm run create-admin
 *   -> le mot de passe est demande au clavier (non affiche).
 *
 * Variables reconnues :
 *   ADMIN_USERNAME  (defaut : Ismo)
 *   ADMIN_EMAIL     (obligatoire a la creation)
 *   ADMIN_PASSWORD  (facultatif : sinon saisie masquee ; 12 caracteres minimum)
 * Option : --reset-password  pour changer le mot de passe d'un admin existant.
 *
 * Le mot de passe n'est jamais affiche ni enregistre en clair.
 * ----------------------------------------------------------------------------
 */

require('dotenv').config();
const readline = require('readline');
const { hashPassword } = require('../lib/security');
const { EMAIL_RE, USERNAME_RE } = require('../lib/validate');

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = function (s) {
      if (s.includes(question)) rl.output.write(s);
      else rl.output.write('*');
    };
    rl.question(question, (answer) => { rl.close(); process.stdout.write('\n'); resolve(answer); });
  });
}

async function main() {
  const db = require('../db/database');
  const userRepo = require('../db/repositories/userRepository');
  const sessionRepo = require('../db/repositories/sessionRepository');

  const username = (process.env.ADMIN_USERNAME || 'Ismo').trim();
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const resetPassword = process.argv.includes('--reset-password');

  if (!USERNAME_RE.test(username)) throw new Error('ADMIN_USERNAME invalide (3 à 30 caractères : lettres, chiffres, . _ -).');

  const existing = db.get('SELECT * FROM users WHERE username = ?', [username]);
  const needPassword = !existing || resetPassword || !existing.password_hash;

  let password = process.env.ADMIN_PASSWORD;
  if (needPassword && !password) {
    password = await askHidden(`Mot de passe pour ${username} (12 caractères minimum) : `);
    const confirm = await askHidden('Confirmez le mot de passe : ');
    if (password !== confirm) throw new Error('Les deux saisies ne correspondent pas.');
  }
  if (needPassword && (!password || password.length < 12)) {
    throw new Error('Mot de passe administrateur trop court (12 caractères minimum).');
  }

  if (!existing) {
    if (!EMAIL_RE.test(email)) throw new Error('ADMIN_EMAIL manquant ou invalide.');
    if (userRepo.emailTaken(email)) throw new Error('Cette adresse e-mail est déjà utilisée par un autre compte.');
    const user = userRepo.create({ username, email, passwordHash: await hashPassword(password), name: username, role: 'admin' });
    console.log(`Administrateur créé : ${user.username} <${user.email}> (id ${user.id}).`);
  } else {
    if (email && email !== existing.email) {
      if (!EMAIL_RE.test(email)) throw new Error('ADMIN_EMAIL invalide.');
      if (userRepo.emailTaken(email, existing.id)) throw new Error('Cette adresse e-mail est déjà utilisée par un autre compte.');
      userRepo.updateProfile(existing.id, { email });
    }
    userRepo.setAuthorizationRole(existing.id, 'admin');
    userRepo.setStatus(existing.id, 'active');
    if (needPassword) {
      userRepo.setPassword(existing.id, await hashPassword(password));
      sessionRepo.destroyAllForUser(existing.id);
    }
    const u = userRepo.getById(existing.id);
    console.log(`Compte ${u.username} <${u.email || 'sans e-mail'}> : rôle administrateur confirmé${needPassword ? ', mot de passe mis à jour' : ''}.`);
  }
  db.close();
}

main().catch((e) => {
  console.error('Erreur :', e.message);
  process.exit(1);
});
