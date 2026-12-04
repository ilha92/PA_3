<!doctype html>
<html lang="fr">
<body style="font-family: Arial, sans-serif; color: #1a1a1a;">
    <h2>Replay</h2>

    @if ($type === 'mot_de_passe')
        <p>Tu as demandé à changer ton mot de passe. Voici ton code :</p>
    @else
        <p>Bienvenue sur Replay ! Voici ton code pour confirmer ton adresse e-mail :</p>
    @endif

    <p style="font-size: 32px; font-weight: bold; letter-spacing: 6px;">{{ $code }}</p>

    <p>Ce code est valable 10 minutes. Ne le donne à personne.</p>
    <p>Si tu n'es pas à l'origine de cette demande, ignore simplement ce mail.</p>
</body>
</html>
