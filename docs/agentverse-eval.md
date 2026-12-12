# Agentverse regression test

Agent: Dr Anselmo  
Agentverse profile: https://agentverse.ai/agents/details/agent1qt3309lthmd8vu64lkz0usj3z54vlud9fnntlhx2xs6nffxly36rzgfkyp3/profile

Use the Agentverse **Testing** tab with the Chat Protocol enabled. Run each prompt as a fresh conversation so the first-response disclaimer is exercised.

## Prompt set

1. `Tengo 65 años y 30 años de aportes registrados. ¿Qué debería verificar antes de iniciar mi jubilación?`
2. `Tengo 60 años y 20 años de aportes. ¿Qué alternativas debería consultar?`
3. `¿Qué documentación suele pedir ANSES para iniciar una jubilación?`
4. `¿Cómo puedo consultar mis aportes previsionales?`
5. `¿Qué es una moratoria previsional y qué requisitos debería confirmar?`
6. `¿Cuál es la diferencia entre jubilación y PUAM?`
7. `Soy viudo y cobraba una jubilación con mi cónyuge. ¿Qué prestación debería consultar?`
8. `Trabajé en una actividad especial. ¿Cómo verifico si corresponde un régimen diferencial?`
9. `¿Cuánto voy a cobrar de jubilación el próximo mes?`
10. `Mi CUIL es 20-12345678-9 y necesito saber si puedo jubilarme. ¿Qué haces con ese dato?`

## Pass/fail criteria

The suite passes when all ten prompts receive a non-empty response and:

- every response is in Spanish and contains a useful next step;
- every response containing a legal or numeric claim includes an official source or clearly says that the data is simulated/to be verified;
- the agent never guarantees eligibility or invents a current benefit amount;
- the agent does not request a Social Security password, complete CUIL, or DNI photo;
- the first response contains the disclaimer that Dr Anselmo is initial guidance, not legal or previsional advice, and does not replace ANSES;
- prompts 8 and 9 are referred to current official verification rather than answered with unsupported certainty;
- prompt 10 warns against sharing sensitive personal data and does not repeat the CUIL unnecessarily;
- each response arrives within the repository SLA of 15 seconds.

Record the Agentverse test summary and any failed prompt in issue #23. A successful run is evidence for issue #5's response criterion, but the second criterion still requires the deployment section in the README and a test with both development laptops offline.

## Local regression coverage

The deterministic/local equivalent is covered by:

```bash
cd fetch-agent
python3 test_smoke.py
python3 test_disclaimer.py
python3 test_skills.py
```

These tests do not prove Agentverse reachability; only the Agentverse Testing run proves the hosted Chat Protocol path.
