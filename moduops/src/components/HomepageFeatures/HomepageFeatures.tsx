import React from 'react';
import clsx from 'clsx';
import styles from './styles.module.css';

type FeatureItem = {
  title: string;
  Svg: React.ComponentType<React.ComponentProps<'svg'>>;
  description: JSX.Element;
};

const FeatureList: FeatureItem[] = [
  {
    title: 'Modular, Club and Home Layouts',
    Svg: require('@site/static/img/moduops-mac.svg').default,
    description: (
      <>
        Designed for operations on modular layouts such as Free-mo, club and home layouts of all sizes.
      </>
    ),
  },
  {
    title: 'Easy to Use',
    Svg: require('@site/static/img/moduops-pc.svg').default,
    description: (
      <>
        Spend your time running trains, not managing paperwork. No car cards to fill out, sort or lose, and no staging cars before a session.
      </>
    ),
  },
];

function Feature({title, Svg, description}: FeatureItem) {
  return (
    <div className={clsx('col col--6')}>
      <div className="text--center">
        <Svg className={styles.featureSvg} role="img" />
      </div>
      <div className="text--center padding-horiz--md">
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
    </div>
  );
}

export default function HomepageFeatures(): JSX.Element {
  return (
    <section className={styles.features}>
      <div className="container">
        <div className="row">
          {FeatureList.map((props, idx) => (
            <Feature key={idx} {...props} />
          ))}
        </div>
      </div>
    </section>
  );
}
