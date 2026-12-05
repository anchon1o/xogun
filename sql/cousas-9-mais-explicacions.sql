-- Xōgun en cousas · Parte 9: máis explicacións «como se xoga»
-- Secret Hitler, Campy Creatures (Criaturas de serie B), Flip 7, Flip 7: With a Vengeance,
-- Side Effects e Hex Effects. Pódese repetir sen problema (só enche o que estea baleiro).
SET search_path TO xogun, extensions;

-- Flip 7: With a Vengeance non estaba no catálogo
INSERT INTO games (name, min_players, max_players, min_duration, max_duration, age, year_published, approved)
SELECT 'Flip 7: With a Vengeance', 3, 18, 20, 30, 8, 2026, true
WHERE NOT EXISTS (SELECT 1 FROM games WHERE name = 'Flip 7: With a Vengeance');

UPDATE games SET
  guide_theme = 'Alemaña, anos 30. Liberais contra fascistas nun parlamento onde ninguén sabe quen é quen.',
  guide_goal  = '- Liberais: aprobar 5 leis liberais ou executar a Hitler
- Fascistas: aprobar 6 leis fascistas ou facer chanceler a Hitler despois de 3 leis fascistas',
  guide_setup = '- Reparte en segredo os roles: liberais, fascistas e Hitler
- Ollos pechados: os fascistas recoñécense; con 5 ou 6 persoas tamén Hitler os coñece
- Cada persoa colle un voto Ja! e un voto Nein
- Baralla as 17 leis (6 liberais e 11 fascistas)',
  guide_turn  = '- A presidencia pasa á esquerda; o presidente propón un chanceler
- Todos votan á vez: con maioría de Ja! hai goberno
- O presidente rouba 3 leis, descarta 1 en segredo e pásalle 2 ao chanceler
- O chanceler aproba 1; ningún dos dous pode ensinar as cartas
- Algunhas leis fascistas dan un poder ao presidente: investigar, ver leis, executar…',
  guide_end   = '- 5 leis liberais ou Hitler executado: gañan os liberais
- 6 leis fascistas ou Hitler chanceler con 3 fascistas aprobadas: gañan os fascistas',
  guide_tips  = '- 3 votacións fallidas seguidas: apróbase a lei de enriba do mazo, sen poder
- O último presidente e o último chanceler non poden ser chanceler (con 5 persoas, só o chanceler)
- Con 5 leis fascistas, o goberno pode vetar a axenda',
  guide_layout = 'xogadores: 7
arriba: mazo Leis (17)
arriba: descarte Descartes
centro: taboleiro Taboleiro liberal
centro: taboleiro Taboleiro fascista
abaixo: tarxeta Presidente e chanceler
xogador: tarxeta Rol secreto
xogador: man Votos Ja! e Nein'
WHERE name = 'Secret Hitler' AND guide_theme IS NULL AND guide_goal IS NULL;

UPDATE games SET
  guide_theme = 'Criaturas de serie B: científicos tolos que mandan os seus monstros a capturar mortais para experimentar.',
  guide_goal  = '- Capturar os mortais que máis puntos dan
- Gaña quen máis puntos teña despois de 3 roldas',
  guide_setup = '- Cada persoa: as súas criaturas (mesma man para todos), un marcador de empate e un ollo no 0
- Prepara o mazo de mortais segundo o número de persoas
- Mazo de localizacións: unha por rolda; a terceira é o Acto Final
- Os marcadores de empate en orde no medidor de choques',
  guide_turn  = '- Descobre tantos mortais como xogadores
- Todos escollen unha criatura en segredo e revélanse á vez
- Habilidades de un punto: actívanse antes de capturar, de máis forte a máis feble
- Captura primeiro a criatura máis forte, despois a seguinte… (as de dous puntos actívanse ao capturar)
- Empate de forza: manda a orde do medidor; quen gañou o empate baixa ao fondo',
  guide_end   = '- Fin de rolda: a localización é para quen máis iconas dela capturou
- Contade os puntos dos mortais (os azuis restan) e move o ollo
- Os axudantes quedan; o resto volve ao mazo e todos recuperan a man
- Tras a terceira rolda gaña quen máis puntos ten',
  guide_tips  = '- Todos tedes as mesmas criaturas: adiviña que vai xogar cada quen
- A Besta (7) dá 3 puntos se a gardas na man ata o final da rolda
- O Vampiro cancela a habilidade da criatura da túa esquerda',
  guide_layout = 'arriba: mazo Mortais
arriba: mazo Localizacións
centro: fila 4 Mortais descubertos
abaixo: marcador Medidor de choques
xogador: man Criaturas
xogador: fichas Ollo e marcador'
WHERE name = 'Campy Creatures' AND guide_theme IS NULL AND guide_goal IS NULL;

UPDATE games SET
  guide_theme = 'Un xogo de cartas de tentar a sorte: ata onde te atreves a seguir roubando?',
  guide_goal  = '- Sumar puntos coas cartas de número sen repetir ningún
- Gaña quen chegue antes a 200 puntos',
  guide_setup = '- Baralla o mazo: do 12 hai 12 cartas, do 11 hai 11… e do 1 e o 0, unha
- Quen reparte dá unha carta boca arriba a cada persoa
- As cartas de acción resólvense ao momento',
  guide_turn  = '- Na túa quenda: pides outra carta ou plántaste
- Se repites un número, rebentas: 0 puntos nesta rolda
- 7 números distintos = Flip 7: +15 e a rolda acaba ao momento
- Modificadores: +2 a +10 e ×2 (dobra só os números)
- Accións: Conxelar (obriga a plantarse), Tres máis, Segunda oportunidade',
  guide_end   = '- A rolda acaba cando todos se plantaron ou rebentaron
- Suma os números, aplica ×2 e despois os +
- Ao final dunha rolda, quen pase de 200 e teña máis puntos, gaña',
  guide_tips  = '- Os números altos dan máis puntos pero hai máis copias: rebentan máis
- Segunda oportunidade: descartas a repetida e segues vivo',
  guide_layout = 'centro: mazo Mazo
dereita: descarte Descartes
xogador: fila 5 Cartas boca arriba'
WHERE name = 'Flip 7' AND guide_theme IS NULL AND guide_goal IS NULL;

UPDATE games SET
  guide_theme = 'Flip 7 en versión malvada: as mesmas regras, pero ningunha carta está a salvo.',
  guide_goal  = '- Sumar puntos sen repetir números e fastidiar ao resto
- Gaña quen chegue antes a 200 puntos',
  guide_setup = '- Baralla o mazo e escolle quen reparte
- Dá unha carta boca arriba a cada persoa; accións e modificadores resólvense ao momento',
  guide_turn  = '- Pides outra carta ou plántaste; se repites número, rebentas
- Accións: Unha máis, Intercambiar, Roubar, Descartar e Catro máis
- As accións e modificadores podes quedalos ou darllos a quen non rebentou
- Modificadores: ÷2 e restar de -2 a -10',
  guide_end   = '- 7 números distintos: +15 e a rolda acaba ao momento
- Puntuación: suma, divide entre 2, resta os negativos (mínimo 0)
- Ao final dunha rolda, quen pase de 200 e teña máis puntos, gaña',
  guide_tips  = '- O Cero: a túa man vale 0 salvo que fagas Flip 7, e tes que seguir pedindo
- O 7 Gafe: descartas todo o que tes diante agás el
- O 13 da Sorte: un segundo 13 non te fai rebentar',
  guide_layout = 'centro: mazo Mazo
dereita: descarte Descartes
xogador: fila 5 Cartas boca arriba'
WHERE name = 'Flip 7: With a Vengeance' AND guide_theme IS NULL AND guide_goal IS NULL;

UPDATE games SET
  guide_theme = 'Xogo de cartas «fastidia ao rival» con humor negro: medicamentos que curan uns trastornos e provocan outros.',
  guide_goal  = '- Ser a primeira persoa en tratar todos os trastornos da túa psique',
  guide_setup = '- Aparta os trastornos e reparte 4 boca arriba a cada persoa (3 se sodes 6 ou máis): é a túa psique
- Ninguén pode ter dous trastornos iguais
- Mete o resto no mazo, baralla e reparte 4 cartas a cada man',
  guide_turn  = '- Rouba 2 cartas e fai ata 2 xogadas
- Tratar: pon un medicamento enriba do trastorno que cura
- Contaxiar: se alguén tomou un medicamento, podes darlle un trastorno dos seus efectos secundarios
- Terapia: descarta a terapia e un trastorno teu
- Crise: ponla sobre un trastorno sen tratar doutra persoa e cumpre o castigo',
  guide_end   = '- Gaña quen trata antes todos os trastornos da súa psique',
  guide_tips  = '- Ao final da quenda non podes ter máis de 6 cartas
- Podedes negociar e pasarvos cartas, pero só se xoga na túa quenda
- Quen non tomou ningún medicamento non pode recibir trastornos novos',
  guide_layout = 'centro: mazo Mazo
dereita: descarte Descartes
xogador: fila 4 Psique (trastornos)
xogador: man 4 cartas'
WHERE name = 'Side Effects' AND guide_theme IS NULL AND guide_goal IS NULL;

UPDATE games SET
  guide_theme = 'Un aprendiz de alquimista medieval enfeitizouse a si mesmo. Os remedios curan… e traen meigallos novos.',
  guide_goal  = '- Ser a primeira persoa en curar todos os meigallos da túa sombra',
  guide_setup = '- Aparta os meigallos e reparte 4 boca arriba a cada persoa: é a túa sombra
- Ninguén pode ter dous meigallos iguais
- Mete o resto no mazo, baralla e reparte 4 cartas a cada man',
  guide_turn  = '- Rouba 2 cartas e fai ata 2 xogadas
- Curar: pon un remedio enriba do meigallo que cura
- Enfeitizar: se alguén usou un remedio, dálle un meigallo dos seus efectos («pode causar»)
- Desastre: sobre un meigallo sen curar doutra persoa, cumpre o castigo
- Alquimia: 3 remedios distintos para roubar un remedio, ou 3 meigallos para roubar unha carta',
  guide_end   = '- Gaña quen cura antes todos os meigallos da súa sombra',
  guide_tips  = '- Aceite de serpe cura calquera meigallo, pero pérdelo se che caen cun desastre
- Mal de ollo: xógao ao recibir un desastre e quen cho mandou sofre o mesmo
- Ao final da quenda non podes ter máis de 6 cartas',
  guide_layout = 'centro: mazo Mazo
dereita: descarte Descartes
xogador: fila 4 Sombra (meigallos)
xogador: man 4 cartas'
WHERE name = 'Hex Effects' AND guide_theme IS NULL AND guide_goal IS NULL;

SELECT 'Parte 9 feita' AS resultado,
  (SELECT count(*) FROM games WHERE guide_goal IS NOT NULL) AS xogos_con_explicacion;
